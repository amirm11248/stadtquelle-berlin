**[Deutsch](../submission/datenquellen.de.md) | [English](sources.en.md)** · [Overview](../README.en.md)

# Sources and processing

Geoportal Berlin · [DL-DE-Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). Catalogue entries were checked on 27 December 2026. Retrieval dates do not guarantee that the underlying observations were current.

## Berlin datasets

The first seven datasets were retrieved on 18 December 2026. The links open the original German catalogue entries.

| Dataset | Provider | Use |
|---|---|---|
| [Drinking fountains](https://daten.berlin.de/datensaetze/trinkwasserbrunnen-wfs-47dba2c3) | Berliner Wasserbetriebe | Existing supply, restrictions and network connections |
| [Public green spaces and playgrounds](https://daten.berlin.de/datensaetze/grunanlagenbestand-berlin-einschliesslich-der-offentlichen-spielplatze-wfs-737fd0a4) | Berlin Senate Department for Mobility, Transport, Climate Action and the Environment | Official designation, interior points and candidate sites |
| [Pedestrian network](https://daten.berlin.de/datensaetze/fussgangernetz-wfs-f1995e5e) | Berlin Senate Department for Mobility, Transport, Climate Action and the Environment | Nodes, edges and routes |
| [Climate analysis maps 2022](https://daten.berlin.de/datensaetze/klimaanalysekarten-2022-umweltatlas-wfs-255aead2) | Berlin Senate Department for Urban Development, Building and Housing | PET at 14:00 in built-up areas and green spaces |
| [ALKIS district boundaries](https://daten.berlin.de/datensaetze/alkis-berlin-bezirke-wfs-ced31d7d) | Berlin Senate Department for Urban Development, Building and Housing | District assignment |
| [Major road network](https://daten.berlin.de/datensaetze/ubergeordnetes-strassennetz-bestand-wfs-bd47aaa2) | Berlin Senate Department for Mobility, Transport, Climate Action and the Environment | Base map |
| [Urban structure 2020](https://daten.berlin.de/datensaetze/stadtstruktur-2020-umweltatlas-wfs-cca244ae) | Berlin Senate Department for Urban Development, Building and Housing | Base map |
| [Colour orthophotos 2025 (DOP20RGBI)](https://daten.berlin.de/datensaetze/digitale-farbige-orthophotos-2025-dop20rgbi-wms-6529de5a) | Berlin Senate Department for Urban Development, Building and Housing | Retrieved 26–27 December 2026. Routes drawn as a separate layer |
| [Social development monitoring (MSS) 2025](https://daten.berlin.de/datensaetze/monitoring-soziale-stadtentwicklung-mss-2025-wfs-67692212) | Berlin Senate Department for Urban Development, Building and Housing | Retrieved 27 December 2026. Planning area status classes 1–4 as of December 2024 |

## Census grid

[2022 Census population grid](https://www.destatis.de/static/DE/zensus/gitterdaten/Zensus2022_Bevoelkerungszahl.zip) © Statistische Ämter des Bundes und der Länder, 2024. DL-DE/BY-2.0. The 100 m grid refers to 15 May 2022 and was retrieved on 18 December 2026. Cell centres were transformed from EPSG:3035 to EPSG:25833 to select the Berlin extract, connect cells to the walking network and sum their populations.

[Parameters and checksums](https://amirm11248.github.io/stadtquelle-berlin/evidence/manifest.json) · [Licences](https://amirm11248.github.io/stadtquelle-berlin/hinweise.txt) · [Model tables](https://amirm11248.github.io/stadtquelle-berlin/evidence/scenarios.csv.gz) · [Source archive](https://amirm11248.github.io/stadtquelle-berlin/stadtquelle-source.zip)
