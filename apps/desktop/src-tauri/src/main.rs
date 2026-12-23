//! The widget's window (.arch/0013). Everything drawn in it is the page in
//! ../src; this only opens the window, remembers where it was put, and keeps
//! a second copy from starting.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::Manager;
use tauri_plugin_window_state::StateFlags;

/// Wayland lets no program place its window, keep it under the others or leave
/// the taskbar. X11 does, and every Wayland desktop runs X11 programs too.
#[cfg(target_os = "linux")]
fn prefer_x11() {
    let unset = |name: &str| std::env::var_os(name).is_none();
    if unset("GDK_BACKEND") && !unset("DISPLAY") {
        std::env::set_var("GDK_BACKEND", "x11");
    }
    // Without this the window stays blank on some NVIDIA drivers.
    if unset("WEBKIT_DISABLE_DMABUF_RENDERER") {
        std::env::set_var("WEBKIT_DISABLE_DMABUF_RENDERER", "1");
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    prefer_x11();

    tauri::Builder::default()
        // Opened again: bring the one that runs to the front.
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        // The place only: the page sets the size, and shows the window.
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(StateFlags::POSITION)
                .build(),
        )
        .plugin(tauri_plugin_autostart::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .run(tauri::generate_context!())
        .expect("the widget could not start");
}
