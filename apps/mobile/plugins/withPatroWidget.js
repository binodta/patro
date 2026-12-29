/**
 * Adds the Android home-screen widget (targets/android-widget) to the native
 * project Expo generates at prebuild. android/ is never edited by hand: this
 * plugin is the only place the widget is wired in (.arch/0003).
 *
 * - Copies the Kotlin sources, the unit test and the widget's resources, and
 *   appends its R8 keep rules (targets/android-widget/proguard-rules.pro).
 * - Copies data/range.json, data/events/*.json and data/manifest.json, plus the
 *   display font, into assets/patro, so the widget reads the same generated
 *   data as every client and works with no network. A data update the app
 *   downloads (.arch/0004) is read from app storage instead.
 * - Adds Glance and the Compose compiler plugin at React Native's Kotlin
 *   version, the receiver, and the alarm, boot and notification permissions
 *   it and the notification-bar date (DateNotification.kt) need.
 * - Gives the launch screen the app's paper, not Expo's placeholder drawing.
 */
const fs = require("node:fs");
const path = require("node:path");
const {
  AndroidConfig,
  withAndroidManifest,
  withAndroidStyles,
  withAppBuildGradle,
  withDangerousMod,
  withGradleProperties,
  withProjectBuildGradle,
} = require("expo/config-plugins");

const GLANCE = "androidx.glance:glance-appwidget:1.2.0";
const TEST_DEPS = ["junit:junit:4.13.2", "org.json:json:20261213"];
const MOBILE = path.join(__dirname, "..");
const DATA = path.join(MOBILE, "../../data");
const WIDGET = path.join(MOBILE, "targets/android-widget/src");

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

/** React Native's Kotlin version, so the Compose compiler plugin matches it exactly. */
function reactNativeKotlinVersion() {
  const pkg = require.resolve("react-native/package.json", { paths: [MOBILE] });
  const toml = path.join(path.dirname(pkg), "gradle/libs.versions.toml");
  const match = /^kotlin\s*=\s*"([^"]+)"/m.exec(fs.readFileSync(toml, "utf8"));
  if (!match) throw new Error(`no kotlin version in ${toml}`);
  return match[1];
}

const withFiles = (config) =>
  withDangerousMod(config, [
    "android",
    (config) => {
      const app = path.join(config.modRequest.platformProjectRoot, "app/src");
      copyDir(path.join(WIDGET, "main/java"), path.join(app, "main/java"));
      copyDir(path.join(WIDGET, "main/res"), path.join(app, "main/res"));
      copyDir(path.join(WIDGET, "test/java"), path.join(app, "test/java"));
      const assets = path.join(app, "main/assets/patro");
      fs.rmSync(assets, { recursive: true, force: true });
      fs.mkdirSync(path.join(assets, "events"), { recursive: true });
      fs.copyFileSync(path.join(DATA, "range.json"), path.join(assets, "range.json"));
      fs.copyFileSync(path.join(DATA, "manifest.json"), path.join(assets, "manifest.json"));
      for (const f of fs.readdirSync(path.join(DATA, "events"))) {
        fs.copyFileSync(path.join(DATA, "events", f), path.join(assets, "events", f));
      }
      fs.copyFileSync(path.join(MOBILE, "assets/fonts/PatroDisplay.ttf"), path.join(assets, "PatroDisplay.ttf"));
      const rules = path.join(config.modRequest.platformProjectRoot, "app/proguard-rules.pro");
      const ours = fs.readFileSync(path.join(WIDGET, "../proguard-rules.pro"), "utf8");
      if (!fs.readFileSync(rules, "utf8").includes(ours)) fs.appendFileSync(rules, `\n${ours}`);
      return config;
    },
  ]);

const withKotlinVersion = (config) =>
  withGradleProperties(config, (config) => {
    const key = "android.kotlinVersion";
    config.modResults = config.modResults.filter((item) => !(item.type === "property" && item.key === key));
    config.modResults.push({ type: "property", key, value: reactNativeKotlinVersion() });
    return config;
  });

const withComposeClasspath = (config) =>
  withProjectBuildGradle(config, (config) => {
    const line = `    classpath("org.jetbrains.kotlin:compose-compiler-gradle-plugin:$kotlinVersion")`;
    if (!config.modResults.contents.includes("compose-compiler-gradle-plugin")) {
      config.modResults.contents = config.modResults.contents.replace(
        /(classpath\(kotlinVersion \?[^\n]*\n)/,
        `$1${line}\n`,
      );
    }
    return config;
  });

const withGlanceDependencies = (config) =>
  withAppBuildGradle(config, (config) => {
    let gradle = config.modResults.contents;
    if (!gradle.includes("org.jetbrains.kotlin.plugin.compose")) {
      gradle = gradle.replace(
        'apply plugin: "org.jetbrains.kotlin.android"',
        'apply plugin: "org.jetbrains.kotlin.android"\napply plugin: "org.jetbrains.kotlin.plugin.compose"',
      );
    }
    if (!gradle.includes(GLANCE)) {
      const deps = [`    implementation("${GLANCE}")`, ...TEST_DEPS.map((d) => `    testImplementation("${d}")`)].join("\n");
      gradle = gradle.replace(/^dependencies \{\n/m, `dependencies {\n    // The home-screen widget (plugins/withPatroWidget.js)\n${deps}\n`);
    }
    config.modResults.contents = gradle;
    return config;
  });

/**
 * The launch screen: plain paper, light or dark. Android 12 and later draws the
 * app's icon on it. Expo's template shows its icon-design grid here instead.
 */
const withLaunchScreen = (config) =>
  withAndroidStyles(config, (config) => {
    const style = config.modResults.resources.style.find((s) => s.$.name === "Theme.App.SplashScreen");
    const background = style?.item.find((i) => i.$.name === "android:windowBackground");
    if (!background) throw new Error("withPatroWidget: the styles.xml template changed; the launch screen was not set");
    background._ = "@color/patro_launch";
    return config;
  });

/**
 * Signs release builds with the Play upload key when the owner's
 * ~/.gradle/gradle.properties names one (.arch/0012, scripts/upload-key.sh),
 * and otherwise with the debug key, for a phone at the desk. No secret is
 * ever in the repo.
 */
const withUploadSigning = (config) =>
  withAppBuildGradle(config, (config) => {
    let gradle = config.modResults.contents;
    if (!gradle.includes("PATRO_UPLOAD_STORE_FILE")) {
      const before = gradle;
      gradle = gradle.replace(
        /^    signingConfigs \{\n/m,
        `    signingConfigs {
        if (findProperty('PATRO_UPLOAD_STORE_FILE')) {
            upload {
                storeFile file(findProperty('PATRO_UPLOAD_STORE_FILE'))
                storePassword findProperty('PATRO_UPLOAD_STORE_PASSWORD')
                keyAlias findProperty('PATRO_UPLOAD_KEY_ALIAS')
                keyPassword findProperty('PATRO_UPLOAD_KEY_PASSWORD')
            }
        }
`,
      );
      gradle = gradle.replace(
        /(\n        release \{[^}]*?signingConfig )signingConfigs\.debug/,
        "$1findProperty('PATRO_UPLOAD_STORE_FILE') ? signingConfigs.upload : signingConfigs.debug",
      );
      if (gradle.split("PATRO_UPLOAD_STORE_FILE").length !== 4 || gradle === before) {
        throw new Error("withPatroWidget: the build.gradle template changed; the upload signing was not added");
      }
    }
    config.modResults.contents = gradle;
    return config;
  });

/**
 * The entries of the phone's widget list (PatroWidgetReceiver.kt). The first
 * hears the alarm and the system's broadcasts for all of them.
 */
const WIDGETS = [
  { receiver: ".widget.PatroWidgetReceiver", label: "पात्रो", info: "@xml/patro_widget_info" },
  { receiver: ".widget.PatroStripWidgetReceiver", label: "पात्रो: एक लाइन", info: "@xml/patro_widget_strip_info" },
  { receiver: ".widget.PatroWideWidgetReceiver", label: "पात्रो र अर्को बिदा", info: "@xml/patro_widget_wide_info" },
];
const BROADCASTS = [
  "android.intent.action.TIME_SET",
  "android.intent.action.TIMEZONE_CHANGED",
  "android.intent.action.BOOT_COMPLETED",
  "android.intent.action.MY_PACKAGE_REPLACED",
];

const withReceiver = (config) =>
  withAndroidManifest(config, (config) => {
    const manifest = config.modResults.manifest;
    const permissions = (manifest["uses-permission"] ??= []);
    const add = (name, extra = {}) => {
      if (!permissions.some((p) => p.$["android:name"] === name)) permissions.push({ $: { "android:name": name, ...extra } });
    };
    // Up to Android 12L exact alarms are granted by default. From 13 on they
    // need USE_EXACT_ALARM, which Google Play allows only to alarm apps and
    // calendars with event notifications, so the widget goes without
    // (.arch/0012).
    add("android.permission.SCHEDULE_EXACT_ALARM", { "android:maxSdkVersion": "32" });
    add("android.permission.RECEIVE_BOOT_COMPLETED");
    // The date in the notification bar, only once the reader turns it on (.arch/0015).
    add("android.permission.POST_NOTIFICATIONS");

    // An .ics or .csv file opened from another app (Files, Gmail, WhatsApp)
    // comes to the app (.arch/0024). Written here, not in app.json's
    // intentFilters, whose filter carries a data-generated attribute that
    // lint stops the build at. Apps send a .csv under any of these types.
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(config.modResults);
    const TYPES = ["text/calendar", "text/csv", "text/comma-separated-values", "application/csv"];
    const isOurs = (f) => (f.data ?? []).some((d) => TYPES.includes(d.$["android:mimeType"]));
    activity["intent-filter"] = [
      ...(activity["intent-filter"] ?? []).filter((f) => !isOurs(f)),
      {
        action: [{ $: { "android:name": "android.intent.action.VIEW" } }],
        category: [{ $: { "android:name": "android.intent.category.DEFAULT" } }],
        data: ["content", "file"].flatMap((scheme) => TYPES.map((type) => ({ $: { "android:scheme": scheme, "android:mimeType": type } }))),
      },
    ];

    // The theme switch tells Android the reader's choice (src/theme.ts,
    // modules/patro-widget), which changes the app's uiMode: the activity
    // takes that in place rather than restarting. Expo's template already
    // lists it; this keeps it so if the template changes.
    const changes = (activity.$["android:configChanges"] ?? "").split("|").filter(Boolean);
    if (!changes.includes("uiMode")) activity.$["android:configChanges"] = [...changes, "uiMode"].join("|");

    const application = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);
    application.receiver = (application.receiver ?? []).filter((r) => !WIDGETS.some((w) => w.receiver === r.$["android:name"]));
    WIDGETS.forEach(({ receiver, label, info }, i) => {
      const actions = ["android.appwidget.action.APPWIDGET_UPDATE", ...(i === 0 ? BROADCASTS : [])];
      application.receiver.push({
        $: { "android:name": receiver, "android:exported": "true", "android:label": label },
        "intent-filter": [{ action: actions.map((name) => ({ $: { "android:name": name } })) }],
        "meta-data": [{ $: { "android:name": "android.appwidget.provider", "android:resource": info } }],
      });
    });
    return config;
  });

module.exports = (config) =>
  withReceiver(withLaunchScreen(withUploadSigning(withGlanceDependencies(withComposeClasspath(withKotlinVersion(withFiles(config)))))));
