use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;

pub struct ConfigManager {
    config_path: PathBuf,
    configs: HashMap<String, String>,
}

impl ConfigManager {
    pub fn new(config_dir: PathBuf) -> Self {
        let config_path = config_dir.join("config.json");
        let configs = if config_path.exists() {
            if let Ok(content) = fs::read_to_string(&config_path) {
                if let Ok(json) = serde_json::from_str::<HashMap<String, String>>(&content) {
                    json
                } else {
                    HashMap::new()
                }
            } else {
                HashMap::new()
            }
        } else {
            HashMap::new()
        };
        Self { config_path, configs }
    }

    pub fn get(&self, key: &str) -> Result<Option<String>, String> {
        Ok(self.configs.get(key).cloned())
    }

    pub fn set(&mut self, key: &str, value: &str) -> Result<(), String> {
        self.configs.insert(key.to_string(), value.to_string());
        self.save()?;
        Ok(())
    }

    pub fn get_all(&self) -> Result<HashMap<String, String>, String> {
        Ok(self.configs.clone())
    }

    fn save(&self) -> Result<(), String> {
        let json = serde_json::to_string_pretty(&self.configs)
            .map_err(|e| format!("序列化配置失败: {}", e))?;
        fs::write(&self.config_path, json)
            .map_err(|e| format!("写入配置文件失败: {}", e))?;
        Ok(())
    }
}