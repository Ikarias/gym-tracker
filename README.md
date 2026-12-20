# Gym Tracker

Een lichte, zelf-gehoste **Fitness Tracker** die je direct via Docker Compose kunt draaien.

## Functies
- **Apparatuur beheren:** Vink aan of uit welke apparaten en handgereedschappen er in jouw gym aanwezig zijn, en voeg eigen apparatuur toe.
- **Per apparaat loggen:** Houd per apparaat of handgereedschap eenvoudig **reps, kg, minuten en/of afstand (km)** bij.
- **Persistente opslag:** Alle data wordt opgeslagen in een lokale SQLite-database (`./data/fitness.db`).

## Snel starten met Docker Compose

1. Pak dit project uit (of clone het vanaf GitHub).
2. Start de container:
   ```bash
   docker compose up -d --build
   ```
3. Open je browser op `http://localhost:3000`.
