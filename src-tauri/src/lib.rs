mod sandbox;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .setup(|app| {
      if cfg!(debug_assertions) {
        app.handle().plugin(
          tauri_plugin_log::Builder::default()
            .level(log::LevelFilter::Info)
            .build(),
        )?;
      }
      Ok(())
    })
    .invoke_handler(tauri::generate_handler![
      sandbox::test_image_processing,
      sandbox::describe_image,
      sandbox::describe_image_with_ocr,
      sandbox::proxy_fetch,
      sandbox::open_temp_dir,
      sandbox::get_temp_dir,
      sandbox::execute_python
    ])
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
