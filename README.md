# Gym Tracker v2.0

Een grafische, zelf-gehoste **Fitness Tracker** die je direct via Docker Compose of Dockhand kunt draaien.

## Nieuwe functies in v2.0
- **Dashboard KPI's:** Sets (7d), Volume (30d), Streak en totaal aantal PR's.
- **Activiteiten-heatmap:** GitHub-stijl kalender van je laatste 13 weken.
- **Chart.js Grafieken:** Progressiegrafiek per apparaat (KG, Volume, Reps, Afstand, Minuten) en overzicht van meest gebruikte apparatuur.
- **Automatische PR-detectie:** Gouden `🏆 PR`-badge en melding bij een nieuw persoonlijk record.
- **Ingebouwde Rusttimer:** Zwevende aftelklok (60s / 90s / 120s) met piepje en trilling.
- **Trainingsschema's (Templates):** Filter je gym op routines zoals *Full Body*, *Cardio* of je eigen schema's.
- **Snel-kopieer knop:** `+1 set` knop om je vorige set direct te herhalen.
- **CSV & JSON Export:** Download al je trainingsdata vanuit het tabblad *Statistieken*.
- **PWA-ondersteuning:** Installeerbaar op je telefoon via het browsermenu.

## Starten met Docker Compose
```bash
docker compose up -d --build
```
