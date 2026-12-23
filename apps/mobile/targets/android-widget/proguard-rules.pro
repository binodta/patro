# The widget's keep rules, appended to android/app/proguard-rules.pro by
# plugins/withPatroWidget.js.
# Glance schedules its updates with WorkManager, which opens its Room database
# by reflection. R8 in release builds would remove the generated class, and the
# app would crash at start ("Failed to create an instance of WorkDatabase").
-keep class androidx.work.impl.WorkDatabase_Impl { <init>(...); }
-keep class * extends androidx.room.RoomDatabase { <init>(...); }
# WorkManager also creates each job's input merger and worker by reflection.
# Without their constructors the widget's drawing job fails ("Could not create
# Input Merger") and the widget shows its loading layout forever.
-keep class * extends androidx.work.InputMerger { <init>(); }
-keep class * extends androidx.work.ListenableWorker { <init>(android.content.Context, androidx.work.WorkerParameters); }
