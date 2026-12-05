/**
 * Prowesstics link preview for Google Chat.
 *
 * Google Chat does not build preview cards from a website's own preview tags. It only
 * shows a card for an outside link when a Chat app is registered for that address.
 * This Apps Script Chat app is registered for harish-e-g.github.io: whenever anyone in
 * the organisation posts a portal link, Chat calls onMessage() and the app attaches the
 * Prowesstics card (thumbnail, title, description, Open button) under the message.
 */
var PORTAL = 'https://harish-e-g.github.io/prowesstics-solution-portal/';
var THUMB = PORTAL + 'img/og-preview.jpg';
var ICON = PORTAL + 'img/icon-192.png';

function previewCard_(url) {
  return {
    cardId: 'prowesstics-preview',
    card: {
      header: {
        title: 'Prowesstics AI Solution Portal',
        subtitle: 'harish-e-g.github.io',
        imageUrl: ICON,
        imageType: 'CIRCLE'
      },
      sections: [{
        widgets: [
          { image: { imageUrl: THUMB, altText: 'Prowesstics AI Solution Portal with live AI camera tracking', onClick: { openLink: { url: url } } } },
          { textParagraph: { text: 'Computer vision with live tracking for factories, warehouses, retail, safety and gyms. Nine live AI modules.' } },
          { buttonList: { buttons: [{ text: 'Open the portal', onClick: { openLink: { url: url } } }] } }
        ]
      }]
    }
  };
}

/** Called by Google Chat when a message contains a link matching the configured pattern. */
function onMessage(event) {
  var matched = event && event.message && event.message.matchedUrl && event.message.matchedUrl.url;
  if (matched) {
    return { actionResponse: { type: 'UPDATE_USER_MESSAGE_CARDS' }, cardsV2: [previewCard_(matched)] };
  }
  // Direct message to the app: reply with the card so people can grab the link.
  return { cardsV2: [previewCard_(PORTAL)] };
}

function onAddToSpace(event) {
  return { text: 'Prowesstics links posted here will now show a preview card.' };
}

function onRemoveFromSpace(event) {}
