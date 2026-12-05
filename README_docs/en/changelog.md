# Changelog page

`/changelog` shows the historical EndlessPixel server updates: core upgrades, plugin and mod changes, configuration tweaks, and fixes. Entries are grouped into collapsible months; the latest month is open by default, with expand-all / collapse-all controls.

## Data source

The server component reads `Server_Update/Custom.xaml` from the `EndlessPixel-PCL2-Homepage` repository, parses the dated cards, and groups them by month:

`https://raw.githubusercontent.com/EndlessPixel/EndlessPixel-PCL2-Homepage/main/Server_Update/Custom.xaml`

The PCL2 homepage remains the single source of truth; the website simply adds another reader.

## Cache and fallback

- The page revalidates hourly (`revalidate = 3600`).
- If the upstream request fails, it falls back to the `data/changelog.xaml` snapshot; refresh that snapshot when PCL2HOME changes.
- A fallback message with a direct source link appears only if the snapshot is also unavailable.
