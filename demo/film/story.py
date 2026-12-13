# Film de demo avec histoire : python film/story.py
# Prerequis : node film/mobile.mjs puis node film/story.mjs <scene> <duree> pour chaque scene, et les voix s*.mp3.
import build

build.LINES.update({
    "h1": "It's almost nine in the evening. Yasmine's kitchen sink is blocked, and her guests arrive tomorrow.",
    "y1": "I need a plumber, today. But who can I trust? And how much will it cost?",
    "n1": "Across town, Nizar is a plumber with nine years of experience.",
    "z1": "I do great work. I just need more clients near me.",
    "p1": "They both pick up their phones, and open testehkni: the platform that connects people with trusted local professionals.",
    "l1": "Available in French, English and Arabic, in light or dark mode.",
    "e1": "The next day, Yasmine's sink works perfectly, and Nizar has a new five-star review.",
    "e2": "testehkni: the right professional, right around the corner.",
})

CLIPS = [
    ("story/scene-hook", 0, 7.5, 1.0, None, [("h1", 0.4)]),
    ("story/scene-yasmine", 0, 7.5, 1.0, None, [("y1", 0.9)]),
    ("story/scene-nizar", 0, 9.3, 1.0, None, [("n1", 0.3), ("z1", 5.3)]),
    ("story/scene-phones", 0, 10.8, 1.0, None, [("p1", 0.5)]),
    # Client
    ("03-demande-client/client", 11.0, 20.0, 1.5, "customer", "03"),
    ("03-demande-client/client", 45.0, 48.5, 1.0, None, None),
    ("05-reservation-paiement-avis/client", 2.5, 8.0, 1.0, None, "04"),
    ("05-reservation-paiement-avis/client", 97.0, 99.7, 1.25, None, "05"),
    ("05-reservation-paiement-avis/client", 103.0, 105.5, 1.0, None, None),
    ("05-reservation-paiement-avis/client", 121.0, 127.0, 1.5, None, None),
    # Prestataire
    ("02-creation-service/prestataire", 27.0, 34.0, 1.25, "provider", "06"),
    ("04-offre-prestataire/prestataire", 5.0, 12.0, 1.5, None, "07"),
    ("04-offre-prestataire/prestataire", 34.0, 37.0, 1.0, None, None),
    ("05-reservation-paiement-avis/prestataire", 22.0, 29.5, 1.5, None, None),
    ("05-reservation-paiement-avis/client", 139.5, 145.0, 1.0, None, "08"),
    # Messagerie et notifications
    ("06-messagerie/prestataire", 151.0, 159.0, 1.5, "messaging", "09"),
    ("08-notifications/cliente", 14.5, 18.5, 1.0, None, None),
    # Admin
    ("07-signalement-moderation/cliente", 9.0, 17.0, 1.5, "admin", "10"),
    ("07-signalement-moderation/admin", 5.0, 11.0, 1.2, None, None),
    ("07-signalement-moderation/admin", 27.5, 32.5, 1.0, None, "11"),
    ("09-tableau-de-bord-admin/admin", 4.0, 7.0, 1.0, None, None),
    ("09-tableau-de-bord-admin/admin", 74.0, 78.0, 1.25, None, None),
    # Langues et themes
    ("10-mode-sombre-clair/cliente", 8.0, 11.0, 1.0, "languages", [("l1", 0.35)]),
    ("11-langues/cliente", 30.0, 32.6, 1.0, None, None),
    ("11-langues/cliente", 61.0, 64.0, 1.0, None, None),
    # Fin
    ("story/scene-end", 0, 7.5, 1.0, None, [("e1", 0.4)]),
    ("END", 0, 4.5, 1.0, None, [("e2", 0.3)]),
]

if __name__ == "__main__":
    build.main(CLIPS, "testehkni-demo")
