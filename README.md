# phuongnguyen0304.github.io

Personal academic website of Phuong Hoang Nguyen, built automatically by GitHub Pages
(Settings → Pages → Deploy from a branch → `main` / `(root)`). No workflow or local install is needed.

## Where to edit content

| To change | Edit |
|---|---|
| Name, position, statement, email, profile links, advisor | `_data/profile.yml` |
| Publications (add, correct, add DOI, feature on home page) | `_data/publications.yml` |
| CV page (education, experience, awards, skills, reviewing) | `_data/cv.yml` |
| Home page text (About, At a glance) | `index.html` |
| Research topics | `_research/*.md` (one file per topic; `order` sets the order) |
| Menu | `_data/nav.yml` |
| CV PDF | replace `assets/pdf/CV_Phuong_Hoang_Nguyen.pdf` (same name) |
| Photos | replace `assets/img/prof_pic.jpg` (home) / `prof_pic_formal.jpg` (contact) |
| Colors and fonts | `assets/css/style.css` (top of the file) |

## Rules
- `.yml` files: indent with spaces only and line up new entries with existing ones.
- Put text that contains a colon in quotes, e.g. `title: "Part 1: A study"`.
- After pushing, check **Actions → pages build and deployment**; a red mark names the file and line to fix.
