# Gym Tracker v2.2

Fixes in v2.2:
- **Database migratie voor `is_pr`:** Bestaande `fitness.db`-databases worden automatisch bijgewerkt (`ALTER TABLE logs ADD COLUMN is_pr`), zodat opslaan van sets direct weer werkt.
- **Expliciete SVG-afmetingen & cache-busting (`app.js?v=2.2`):** Apparaat-afbeeldingen zijn nu altijd direct zichtbaar zonder handmatige cache-reset.
- **Duidelijke foutmelding & bevestiging:** Melding bij succesvol opslaan én duidelijke foutweergave als er iets misgaat.
