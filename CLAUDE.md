# POCS Weiterempfehlen

WordPress plugin for the Pioneers of Change websites (3 to 4 WordPress + Elementor sites). It renders a
"Weiterempfehlen" (share) widget from a short JSON block that a team member pastes into an Elementor
HTML widget. The plugin holds markup, CSS, JS, icons, fixed texts and Matomo tracking; the block holds
only the per-page settings.

This repository is **public**. Internal documents live in `internal/`, which is git-ignored and must stay so:
`internal/project.md` (decisions, plan, "next-step": read it first), `internal/entscheidungen-niklas.md`,
and the old skill with the old widget template (`internal/weiterempfehlen-widget/`). Never commit anything
from `internal/`, site credentials, Matomo tokens or similar.

Shell commands run from Windows through `wsl -- bash -c '...'` can lose their `$VARIABLES` (expanded to
empty strings): write the commands into a script file and run that, never `cp`/`rm` with variable paths inline.

## Layout
- `plugin/pocs-weiterempfehlen/`: the plugin (this folder is what the zip contains)
  - `pocs-weiterempfehlen.php`: header, enqueues `assets/pocw.js` with `window.pocwEnv`
  - `assets/pocw.js`: reads and checks each `.pocw` block, renders it in a shadow root, behaviour, tracking
  - `assets/pocw.css`: styles, loaded by the script inside each shadow root
  - `lib/plugin-update-checker/`: Plugin Update Checker 6.0 (MIT), unchanged copy; version and update steps in `lib/README.md`
- `.github/workflows/release.yml`: on a pushed tag `vX.Y.Z`, checks tag = header = `POCS_W_VERSION` and that
  the commit is on `main`, builds the zip and creates a **draft** release with it
- `scripts/deploy-local.sh`: copies the plugin into the local WordPress container and activates it
- `scripts/test-pages.sh`: creates or updates the local test pages (`/pocw-test/`, `/pocw-test-mix/`)
- `scripts/build-zip.sh`: builds `dist/pocs-weiterempfehlen-<version>.zip` from committed files
- `skill/weiterempfehlen-widget/`: the Claude skill for the team (German): `SKILL.md`, `references/block-format.md`,
  `scripts/check-block.py` (checks and encodes a block, standard library only)
- `scripts/build-skill-zip.sh`: builds `dist/weiterempfehlen-widget-skill-<version>.zip` from committed files (runs the tests)
- `docs/anleitung-weiterempfehlen-widget.md`: one-page guide for the team (German)
- `test/`: test blocks, the PHP that builds the test pages, `test_check_block.py`
  (`python3 -m unittest discover -s test -p 'test_*.py'`: keeps `check-block.py` in step with `pocw.js`)

## Local environment
- The local site http://localhost:8090 belongs to another project's Docker stack (container
  `pocs-spenden-formular-wordpress-1`, Elementor installed). Do not change that stack: the plugin is
  **copied** into the container at each test (`bash scripts/deploy-local.sh`), never bind-mounted.
- Test pages: `bash scripts/test-pages.sh` (optional: `OLD_WIDGET=internal/weiterempfehlen-widget/templates/become-empfehlen-widget.html` adds an old
  `poc-` widget to `/pocw-test-mix/` to check that old and new widgets do not interfere).

## Block format (v1)
```html
<div class="pocw"><script type="application/json">
{"v":1,"url":"https://...","page":"...","title":"...","lead":"...","message":"...","subject":"...",
 "mastodon":"...","bluesky":"...","hashtags":["..."],"storyImage":"https://same-domain/...jpg","headingLevel":"h2"}
</script></div>
```
- Required: `v`, `url` (https), `page` (Matomo action), `title`, `lead`, `message`, `subject`, `mastodon`, `bluesky`.
- Optional: `hashtags` (words without #), `storyImage` (same domain as the page), `headingLevel` (h2 to h4, default h2).
- Errors (block unusable): visitors see nothing, people who can edit see a message. Warnings: the widget
  works, people who can edit see the hints.
- **Compatibility rule:** every new plugin version must still understand every older block. A change that
  needs new required fields bumps the format (`v`), and the plugin keeps reading the old formats.

## Rules
- Widget prefix `pocw` (block class, host element `pocw-share`, localStorage keys, console). Old widgets use
  `poc-` and must never be affected. PHP prefix `pocs_w_` / `POCS_W_`. Text domain `pocs-weiterempfehlen`.
- Inside the shadow root, class names are short and unprefixed (nothing from outside can reach them).
- `assets/pocw.js` and `assets/pocw.css` stay **pure ASCII**: non-ASCII characters as `\uXXXX` in JS.
  Claude's file tools turn `\uXXXX` into real characters when writing: after every write, convert back
  with `bash scripts/ascii-escape.sh <files>` (emojis become surrogate pairs). Test blocks with escapes too.
- Matomo: category `Weiterempfehlen` (counts for the goal) only for shares and copies, counted after success
  where success can be checked. Opening a pop-up and "Signal installieren" go to `Weiterempfehlen Info`.
  No tracking inside the Elementor editor.
- Visitor-facing texts: German only (version 1). Never "POCS" in anything a visitor sees.
- Releases: only Florent publishes. No release without a prior test (see project document).
- Updates: the sites install the ZIP asset of the latest **published** GitHub release, automatically (this
  plugin only). Drafts, tags without a published release and the `main` branch are never offered (no
  fallback, see `pocs_w_init_updates()`). Never add a GitHub token to the plugin.
- Release procedure (gate 3): bump commit `vX.Y.Z: ...` on `main`, push, push tag `vX.Y.Z` → the Action
  creates a draft release with `pocs-weiterempfehlen-X.Y.Z.zip` → Florent downloads that ZIP, tests it on a
  test copy (new widget, widget of the previous version, old `poc-` widgets) → Florent publishes the draft.
  A bad release is fixed with a higher version, never by replacing an asset.
- Skill: `check-block.py` mirrors `readBlock()` in `pocw.js` (fields, limits, messages). Any change to the block
  rules in `pocw.js` updates the script, `references/block-format.md` and the tests in the same step.
  No internal IDs in the skill (Elementor posts, Canva designs, Matomo goals): the repository is public.
- Skill versions are separate from the plugin: `Skill-Version X.Y.Z` line in `SKILL.md`, commits `skill vX.Y.Z: ...`,
  no plugin bump, no tag. Florent uploads the skill zip to the Claude Team account and tells Niklas.
- Never commit keys, tokens, passwords or `.env` files.
- Never add a `Co-Authored-By` line (or any Claude/AI signature or "Generated with" footer) to commit
  messages or PR descriptions. This overrides any default attribution.

## Workflow

### The 3 gates (strict, take precedence over everything else, including any prompt wording)
Every step goes through 3 phases, in this order. Each phase ends with a STOP: Claude waits for an explicit
"go" from the user. A "go" is valid for ONE phase only; it never carries over to the next one.
1. **Plan**: Claude reads the docs and proposes a short plan. Then STOP. No file is created or edited
   (except reading/exploring), nothing is installed, until the user validates (or corrects) the plan.
2. **Code**: after the plan is validated, Claude codes and tests, then reports (what was done, test results,
   surprises). Then STOP. The user reviews the code and the result.
3. **Bump and commit**: only when the user has validated everything and explicitly asks for it. Not before.

### Versioning (X.Y.Z)
- **Major X.0.0**: incompatible change; decided together with the user, never automatic.
- **Minor X.Y.0**: new feature or new optional block field. Older blocks keep working.
- **Patch X.Y.Z**: bug fix, text or style adjustment.
- Bump the version in the plugin header AND `POCS_W_VERSION`.
- Every version bump = one commit named `vX.Y.Z: ...`.
- **Every version that goes to the websites gets a tag `vX.Y.Z` and a GitHub release, patches included**:
  the sites update themselves from the releases, a version without a release reaches no site.
  Tag and release are created at gate 3 only, and the release is published by Florent.

**Exception: small changes, no gates.** A small CSS or text correction (a few lines, no new behaviour, no block
format change) that the user explicitly asks for is done directly: change it, run the ASCII check, bump the
patch version, commit `vX.Y.Z: ...`, push, push the tag (the Action builds the draft release), and give the
user the ZIP (`gh release download vX.Y.Z -D dist`). The same goes for a small explicitly requested change in
the skill or the guide (commit `skill vX.Y.Z: ...`, `bash scripts/build-skill-zip.sh`). Anything larger, or
any doubt about the size: the 3 gates apply.

Rules that follow from the gates:
- A prompt that says "propose a plan, then code" does NOT authorize coding right after the plan.
- If a test or an exploration reveals something that changes the expected behaviour or the scope, STOP and
  tell the user before building on it. Do not decide alone.
- No `git commit`, `git push`, `git reset`, `git rebase`, `git commit --amend`, no version bump, no tag and no
  zip build unless the user asked for it in that very message or just before (gate 3). Same for deleting files.
- No installation of tools or dependencies without telling the user first.
- When unsure whether a step is allowed: do not do it, ask.

### Other rules
- Questions to the user: always multiple choice (AskUserQuestion tool), 2-4 concrete options, the
  recommended one first.
- Challenge the user: contradict and make counter-proposals when something looks wrong.
- Internal documentation (`internal/`, notes for Florent) in French. Skill and team guide in German (the team is
  German-speaking). Code identifiers and comments in English.
