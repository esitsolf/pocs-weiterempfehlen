# POCS Weiterempfehlen

Plugin WordPress de Pioneers of Change : un bloc « Weiterempfehlen » (partage) pour les pages Elementor.
Le plugin contient tout le code (HTML, CSS, JS, icônes, textes fixes, tracking Matomo). Chaque page ne
reçoit qu'un court bloc de réglages, à coller dans un widget HTML d'Elementor.

## Le bloc

```html
<div class="pocw"><script type="application/json">
{
  "v": 1,
  "url": "https://example.org/ma-page/",
  "page": "Ma page 2027",
  "title": "Ma page weiterempfehlen",
  "lead": "Introduction affichée sous le titre.",
  "message": "Texte pour messageries et e-mail. Le lien est ajouté à la fin.",
  "subject": "Objet de l'e-mail",
  "mastodon": "Texte Mastodon (lien et hashtags ajoutés, 500 caractères au total, le lien compte pour 23).",
  "bluesky": "Texte Bluesky (lien ajouté, 300 caractères au total).",
  "hashtags": ["PioneersOfChange"],
  "storyImage": "https://example.org/wp-content/uploads/story.jpg",
  "headingLevel": "h2"
}
</script></div>
```

`hashtags`, `storyImage` et `headingLevel` sont facultatifs. L'image story doit être sur le même domaine
que la page (1080 × 1920 px, JPG, moins de 300 Ko).

Si le bloc contient une erreur, les visiteurs ne voient rien et les personnes connectées qui peuvent
modifier le site voient un message qui explique le problème.

## Licence

GPL-2.0-or-later
