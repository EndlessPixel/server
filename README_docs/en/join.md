# Join Us

`/join` presents the volunteer recruitment notice. The content comes from text provided by the maintainers; the page only organizes it with headings and icons and does not invent roles, promises, or benefits. The wording follows a "free, non-competitive" tone: hard quotas became suggested routines, and punitive phrasing became handoff and communication notes.

## Page structure

- Top notices: volunteer nature, cost policy, and project ownership / official verification
- General requirements: a numbered list applied to every role
- Roles: open-source collaborator, server maintainer, AI knowledge maintainer, and media member
- Role-specific tech icons: developer HTML/CSS/JS/TS/Vue/SCSS/Java, server JSON/YAML/PROPERTIES, AI knowledge Markdown/JSON
- Related repository cards show descriptions and live Star / Fork counts from the GitHub API
- Contact: app-icon cards for QQ / email / Discord / GitHub, plus account and organization links
- Key phrases are bolded; cards use staggered entrance and hover feedback animations

## Data source

Recruitment content lives in `lib/recruitment.ts`. Edit that file to update the notice; new roles also require an icon mapping in the page component.
