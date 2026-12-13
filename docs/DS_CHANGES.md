# DS changes mirrored in code

When the design chat changes a Nabdi DS component or a portal-local component, make the same change in code, log it here, and re-screenshot the affected routes. The DS code was copied from nabdi-supply-web fa801cb; Supply's earlier entries live in its own DS_CHANGES.md.

| Date | Figma set | Change | Code file |
|---|---|---|---|
| 2026-12-13 | Page top (all portal frames, files A/B/C) | Compact page top: no title/description block; page name = last crumb in the Portal Header; page actions on the end of the tabs row (export · secondary · primary, left→right in both languages); actions-only row when there are no tabs; 768 = primary only as a round Icon Button. Only the Dashboard keeps a compact greeting row (~52 px). Supply's page-header.jsx is unchanged. | src/components/portal/page-top.jsx |
