fn main() {
    // tauri.conf.json takes its version from ../package.json; without this line Cargo does not rerun the build
    // script after a version bump, and waraq.exe keeps the old version in its Windows file properties.
    println!("cargo:rerun-if-changed=../package.json");
    tauri_build::build()
}
