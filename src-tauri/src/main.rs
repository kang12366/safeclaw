#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::fs;
use std::sync::Mutex;
use tauri::Manager;

mod sandbox;
mod services;
use services::config::ConfigManager;
use sandbox::{test_image_processing, describe_image, describe_image_with_ocr, proxy_fetch, open_temp_dir, get_temp_dir, execute_python, preview_excel};

struct AppState {
    config_manager: Mutex<ConfigManager>,
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let app_handle = app.handle();
            let config_dir = app_handle.path()
                .app_config_dir()
                .map_err(|e| format!("无法获取配置目录: {}", e))?;
            fs::create_dir_all(&config_dir)
                .map_err(|e| format!("创建配置目录失败: {}", e))?;

            let config_manager = ConfigManager::new(config_dir);
            app.manage(AppState {
                config_manager: Mutex::new(config_manager),
            });
            Ok(())
        })
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            sandbox::test_image_processing,
            sandbox::describe_image,
            sandbox::describe_image_with_ocr,
            sandbox::proxy_fetch,
            sandbox::open_temp_dir,
            sandbox::get_temp_dir,
            sandbox::execute_python,
            sandbox::preview_excel,
            greet,
            echo,
            get_config,
            set_config,
            get_all_configs
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[tauri::command]
fn greet(name: String) -> String {
    format!("Hello, {}! SafeClaw 已准备就绪。", name)
}

#[tauri::command]
fn echo(message: String) -> String {
    format!("你输入了：{}", message)
}

#[tauri::command]
async fn get_config(state: tauri::State<'_, AppState>, key: String) -> Result<Option<String>, String> {
    let config_manager = state.config_manager.lock().unwrap();
    config_manager.get(&key)
}

#[tauri::command]
async fn set_config(state: tauri::State<'_, AppState>, key: String, value: String) -> Result<(), String> {
    let mut config_manager = state.config_manager.lock().unwrap();
    config_manager.set(&key, &value)
}

#[tauri::command]
async fn get_all_configs(state: tauri::State<'_, AppState>) -> Result<std::collections::HashMap<String, String>, String> {
    let config_manager = state.config_manager.lock().unwrap();
    config_manager.get_all()
}
