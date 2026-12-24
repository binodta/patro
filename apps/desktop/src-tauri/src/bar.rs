//! The icon in the desktop's bar, by the StatusNotifierItem protocol: COSMIC,
//! KDE, Ubuntu's GNOME and most others show it. The page draws the icon and
//! decides what a click does; nothing here knows the date.
use std::sync::{
    atomic::{AtomicBool, Ordering},
    Arc, Mutex,
};

use ksni::{
    blocking::{Handle, TrayMethods},
    menu::{MenuItem, StandardItem},
};
use tauri::{AppHandle, Emitter, State};

/// What the page sends: a square RGBA picture, and the words.
#[derive(Clone, serde::Deserialize)]
pub struct Look {
    icon: Vec<u8>,
    title: String,
    show: String,
    open: String,
    quit: String,
}

struct Item {
    app: AppHandle,
    look: Look,
    shown: Arc<AtomicBool>,
}

impl Item {
    fn choice(label: &str, what: &'static str) -> MenuItem<Self> {
        StandardItem {
            label: label.into(),
            activate: Box::new(move |item: &mut Self| {
                let _ = item.app.emit("bar", what);
            }),
            ..Default::default()
        }
        .into()
    }
}

impl ksni::Tray for Item {
    fn id(&self) -> String {
        "com.binodta.patro.widget".into()
    }
    fn title(&self) -> String {
        self.look.title.clone()
    }
    fn tool_tip(&self) -> ksni::ToolTip {
        ksni::ToolTip {
            title: self.look.title.clone(),
            ..Default::default()
        }
    }
    fn icon_pixmap(&self) -> Vec<ksni::Icon> {
        let mut data = self.look.icon.clone();
        // The protocol wants ARGB.
        data.chunks_exact_mut(4).for_each(|px| px.rotate_right(1));
        let side = (data.len() / 4).isqrt() as i32;
        vec![ksni::Icon {
            width: side,
            height: side,
            data,
        }]
    }
    fn activate(&mut self, _x: i32, _y: i32) {
        let _ = self.app.emit("bar", "click");
    }
    fn menu(&self) -> Vec<MenuItem<Self>> {
        vec![
            StandardItem {
                label: self.look.title.clone(),
                enabled: false,
                ..Default::default()
            }
            .into(),
            Self::choice(&self.look.show, "show"),
            Self::choice(&self.look.open, "open"),
            MenuItem::Separator,
            Self::choice(&self.look.quit, "quit"),
        ]
    }
    fn watcher_online(&self) {
        self.shown.store(true, Ordering::Relaxed);
    }
    fn watcher_offline(&self, _reason: ksni::OfflineReason) -> bool {
        self.shown.store(false, Ordering::Relaxed);
        // Wait for the bar to come back.
        true
    }
}

#[derive(Default)]
pub struct Bar {
    item: Mutex<Option<Handle<Item>>>,
    shown: Arc<AtomicBool>,
}

/// Puts the icon in the bar, or changes the one there.
#[tauri::command(async)]
pub fn set_bar(app: AppHandle, state: State<'_, Bar>, bar: Look) -> Result<(), String> {
    let mut item = state.item.lock().map_err(|e| e.to_string())?;
    if let Some(handle) = item.as_ref() {
        handle.update(|it| it.look = bar);
        return Ok(());
    }
    let new = Item {
        app,
        look: bar,
        shown: state.shown.clone(),
    };
    // At login this can start before the bar does: then it waits for it.
    state.shown.store(true, Ordering::Relaxed);
    *item = Some(
        new.assume_sni_available(true)
            .spawn()
            .map_err(|e| e.to_string())?,
    );
    Ok(())
}

/// Whether the desktop has a bar that shows the icon.
#[tauri::command]
pub fn bar_shown(state: State<'_, Bar>) -> bool {
    state.shown.load(Ordering::Relaxed)
}
