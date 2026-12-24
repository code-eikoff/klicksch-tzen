# Klickschätzer

Zeigt zufällige YouTube-Videos. Alle schätzen laut, wie viele Aufrufe das Video hat, dann deckt „Aufrufe anzeigen“ die echte Zahl auf.

App: https://code-eikoff.github.io/klicksch-tzen/

## Einrichtung

1. In der Google Cloud Console die „YouTube Data API v3“ aktivieren und einen API-Schlüssel erstellen. Unter „API-Einschränkungen“ nur diese API erlauben. Keine Website-Einschränkung setzen, weil GitHub den Schlüssel benutzt und nicht der Browser.
2. Hier unter Settings → Secrets and variables → Actions ein „New repository secret“ anlegen. Name: `YOUTUBE_API_KEY`
3. Unter Settings → Pages bei „Source“ den Eintrag „GitHub Actions“ wählen.
4. Unter Actions → „Videos holen und veröffentlichen“ → „Run workflow“ starten.

Danach läuft der Workflow zweimal täglich von selbst. Der Schlüssel bleibt in GitHub und steht nie in der App.

## Fernseher mit Handy steuern

Am Fernseher „Fernseher mit Handy steuern“ wählen und den QR-Code mit dem Handy scannen. Solange das Handy verbunden ist, zeigt der Fernseher unten nur eine schmale Zeile. Mit der TV-Fernbedienung holen die Pfeiltasten die Knöpfe zurück, OK deckt auf oder geht weiter. Die Knopfdrücke laufen über die öffentlichen MQTT-Vermittler broker.emqx.io oder broker.hivemq.com.
