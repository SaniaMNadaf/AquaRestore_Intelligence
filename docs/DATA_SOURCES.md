# AquaRestore Intelligence — Data Sources and Evidence Register

Baseline: 21 December 2026.
This register intentionally separates discussed sources, candidates, confirmed data and synthetic test fixtures. No original environmental dataset was supplied, and no external environmental readings have been retrieved or checked. Geographic OSM features for visualization are documented separately below.

Implementation update: 22 December 2026. Observation, analysis and comparison APIs are available, but no external environmental source has been retrieved or imported. The frontend now includes cached OpenStreetMap geographic features; this does not represent water-quality evidence. API/test examples use synthetic values only.

## Pilot study
Dalavai Lake (also referred to as Dalvoy Lake), Mysuru, Karnataka, India. Verify official naming, location, coordinates and lake boundary with authoritative evidence before importing a permanent GIS profile.

## Source inventory

| ID | Source / evidence | Intended use | Status |
|---|---|---|---|
| DS-01 | Historical Dalavai Lake BOD observations, 2021 | Water-quality trends | Earlier discussions mention 12 observations; exact source file, values, units, dates and station not verified here |
| DS-02 | Historical Dalavai Lake Total Coliform observations, 2021 | Water-quality trends | Earlier discussions mention 12 observations; exact source file, values, units, dates and station not verified here |
| DS-03 | CPCB (Central Pollution Control Board) monitoring publications/data | Historical water-quality records | Candidate; exact dataset, reporting period and station pending |
| DS-04 | KSPCB (Karnataka State Pollution Control Board) monitoring publications/data | Local water-quality records | Candidate; exact dataset and reporting period pending |
| DS-05 | H. Abhilash and M. Mahadevaswamy, “Assessment of Water Quality Parameters and Aquatic Insect Assemblages in Dalvoy Lake, Mysore District, Karnataka, India,” Current World Environment, vol. 16, no. 2, pp. 514–529, 2021; DOI supplied in earlier conversation: 10.12944/CWE.16.2 | Study-area background | Bibliographic lead from earlier discussion only; DOI appears incomplete. Verify title, authors, pages and full DOI against publisher before citing |
| DS-06 | Official restoration reports, work orders, inspections and dated photographs | Restoration timeline and evidence | No verified record ingested |
| DS-07 | Sentinel-2 imagery | Future water extent and geographical observations | Candidate; no image retrieval or processing confirmed |
| DS-08 | Rainfall observations from an appropriate documented source | Seasonal interpretation | Candidate; no verified series ingested |
| DS-09 | Local synthetic test fixtures | Exercise restoration, observation, CSV, comparison and access-control behavior | Synthetic-only fixtures are defined in `backend/tests`; tests have not yet run in this sandbox and are excluded from real-world conclusions |
| DS-10 | OpenStreetMap way 28207860, Dalavayi Kere | Mapped lake outline for the diorama and secondary map | Retrieved and cached in `frontend/src/data/dalavaiBoundary.ts`; OSM-mapped outline, not field-verified or a verified current shoreline |
| DS-11 | Bounded OpenStreetMap API map extract around the lake | Nearby mapped roads, buildings, waterways and land-use context for the diorama | Retrieved and cached on 22 December 2026 from the OSM API map endpoint with bbox `76.647416,12.244383,76.662476,12.263381`; this is the public OSM map API, not Overpass. ODbL 1.0; not independently completeness-checked |

## Required provenance for every observation
Record lake identifier, measured parameter, original value, unit, exact date or documented time resolution, measurement method/source type, source organization/document, source URL/file and relevant sampling location. The observation API stores parameter, value, unit, date, source type/name, sampling location, measurement method and notes. Historical rows may have null sampling location/method until provenance is verified; comparisons exclude unspecified locations and methods. Preserve notes and any quality flags or transformations. If dates are only monthly, do not invent exact sampling days. Missing values must remain missing rather than zero.

For restoration evidence, record the actual documented start/end dates, activity description, status, source and location, plus a reference to the evidence. Do not invent a completed activity to populate a timeline.

## Geographic visualization source notes

The diorama's cached OSM extract is approximately 400 metres beyond the lake
way's bounding box in each direction. It contains 289 road ways, 2 building
footprints, 9 waterways, 1 water feature and 3 land-use/natural features.
Attribution is © OpenStreetMap contributors, licensed under ODbL 1.0. The
frontend links to the OSM copyright page, source extract and lake way.

The public Overpass request could not be completed during implementation; the
bounded OSM API map extract was used instead. Some returned ways have
coordinates beyond the requested box; the renderer clips line and polygon
features to the cache bounds. OSM coverage is incomplete. No paid imagery,
satellite photography, elevation model, building heights/levels, or verified
architectural model is included in the 3D scene. Procedural terrain,
vegetation placements, untagged building heights and estimated road widths
are explicitly illustrative. None of these map features are monitoring
stations or environmental observations.

MapTiler imagery is optional for the secondary Leaflet route only; it is not
used to create the diorama and is not a source for scientific observations.

## Analysis safeguards
- March 2021 versus March 2022 is a possible historical comparison only if both observations actually exist and are comparable.
- Historical readings do not establish the present condition of a lake.
- Compare like parameters, compatible units, sampling context and methods; consider seasons and rainfall.
- Satellite water extent or vegetation signals must not be treated as direct laboratory BOD, DO, pH or coliform measurements. Any proposed index and its interpretation require explicit validation; do not assume NDVI is included in the current MVP.
- API source types `laboratory`, `field_measurement`, `satellite_derived` and `other` are provenance categories, not assurances of method quality. Analysis keeps different source types, units, sampling locations and methods in separate groups. Historical comparison requires matching source type, location and method.
- Supported comparison conversions are limited to numerically equivalent mg/L and g/m³ concentrations and °C/°F temperature conversions. CFU and MPN coliform counts are not treated as interchangeable.
- Parameter interpretations are cautious directional indicators for DO (higher) and BOD, COD, turbidity and coliform (lower), not regulatory thresholds. TDS and temperature are context-dependent. pH needs an explicitly supplied applicable range. None of these outputs demonstrates causality.
- Trend and recurring-deterioration outputs are descriptive. A trend requires at least three observation dates; a recurring directional signal requires at least four distinct dates and three consecutive adverse changes. These are evidence flags, not a scientific validation.
- Reported calendar-day gaps do not imply missing scheduled samples because the platform has no expected sampling cadence.
- Before/after comparisons are not proof that restoration caused changes.
- No single arbitrary lake-health score; use parameter evidence and report insufficient or inconclusive data when warranted.
- Separate synthetic fixtures from actual lake records, including exports and assessments.

## Source entry template (append whenever obtaining evidence)

### DS-XX — [Source title]
- Organization/author:
- Document or dataset name:
- Exact source URL / DOI:
- Date accessed:
- Publication date and observation period:
- Location/station:
- Measurement method, parameters and original units:
- Original file name and storage location:
- License/access restrictions:
- Quality checks and transformations:
- Intended use and limitations:
- Verification status: [candidate / retrieved / checked / imported]

## Pending data tasks
- Obtain the original 2021 Dalavai observations and the exact source citation.
- Verify any research paper against its publisher before carrying it into the final report.
- Locate dated restoration records and additional comparable observations.
- Define the real CSV format based on verified source structure.
- Record and test synthetic fixtures separately from historical observations.
- Obtain a verified, applicable pH interpretation range before drawing conclusions from pH comparisons.
