# Third-party libraries

## plugin-update-checker

- Library: Plugin Update Checker by Janis Elsts
- Source: https://github.com/YahnisElsts/plugin-update-checker
- Version: **6.0** (tag `v6.0`, released 2026-11-06), copied unchanged from the tag archive
- License: MIT (`plugin-update-checker/license.txt`)
- Used in `pocs-weiterempfehlen.php` (`pocs_w_init_updates()`)

### Updating the library

1. Download the tag archive `https://github.com/YahnisElsts/plugin-update-checker/archive/refs/tags/<tag>.tar.gz`
   into a temporary folder and read the release notes (breaking changes, minimum PHP version).
2. Replace `plugin-update-checker/` with the content of the archive, unchanged.
3. On a new minor or major version, update the versioned namespace in `pocs-weiterempfehlen.php`
   (`v6p0` for the `Api` constants, `v6` for the factory) and the version above.
4. Test locally (`bash scripts/deploy-local.sh`, plugins page, "Check for updates") before a release.
