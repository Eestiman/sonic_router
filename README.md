# VPN Sonic Router UI

Страница управления OpenWrt и механизм обновлений для:

`https://github.com/Eestiman/sonic_router`

## Выпуск новой версии

1. Измените файлы страницы, CGI или `updater/install.sh`.
2. При необходимости добавьте UCI-миграции в шаблон `migrate.sh` внутри
   `updater/build-release.ps1`.
3. Соберите пакет:

```powershell
.\updater\build-release.ps1 -Version 1.0.1
```

4. Создайте GitHub Release с тегом `v1.0.1`.
5. Прикрепите к Release два файла из `updater/release/`:
   - `manifest.txt`
   - `sonic-router-update.tar.gz`
6. Отметьте Release как latest.

Сборщик также записывает те же два файла в `dist/`. Этот каталог нужно
закоммитить: роутер сначала загружает его через jsDelivr CDN, а GitHub Release
и зеркало использует как резервные источники. После загрузки роутер проверяет
SHA-256, создаёт резервную копию и откатывает страницу, если новый CGI не
проходит проверку.

Выбранный режим проверки — HTTPS + SHA-256. Он защищает от повреждения файла,
но не от компрометации GitHub-аккаунта или репозитория.
