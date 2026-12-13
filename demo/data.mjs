// Donnees de la demo : comptes et contenus, en francais soigne.
export const DEMO = {
  customer: {
    firstName: 'Yasmine', lastName: 'Ben Salah', email: 'yasmine.bensalah@testehkni.tn',
    phone: '+216 22 418 735', city: 'Tunis', photo: 'yasmine.png',
  },
  provider: {
    firstName: 'Nizar', lastName: 'Haddad', businessName: 'Haddad Plomberie & Chauffage',
    email: 'nizar.haddad@testehkni.tn', phone: '+216 98 512 044', city: 'Tunis',
    categoryLabels: ['Plomberie'],
    bio: "Plombier chauffagiste depuis 2016, j'interviens chez les particuliers du Grand Tunis : fuites, canalisations, chauffe-eau et salles de bain. Devis clair avant chaque intervention et travail garanti.",
    skills: 'Recherche de fuite, débouchage, pose de chauffe-eau, sanitaires',
    serviceArea: 'Tunis, Ariana, La Marsa, Le Bardo',
    years: 9,
    photo: 'nizar.png',
    works: ['travaux-canalisation.png', 'travaux-chauffe-eau.png', 'travaux-evier.png'],
  },
  service: {
    title: 'Débouchage de canalisations',
    description: "Débouchage d'évier, de lavabo, de douche ou de WC avec furet et pompe professionnelle. Diagnostic sur place, intervention rapide et nettoyage après travaux.",
    category: 'PLOMBERIE', city: 'Tunis', priceType: 'FIXED', price: 70,
  },
  request: {
    title: "Évier de cuisine bouché",
    description: "L'eau ne s'écoule presque plus dans l'évier de la cuisine depuis deux jours, malgré un produit déboucheur. Appartement au 3e étage avec ascenseur.",
    address: '12 rue de Marseille, Tunis', budget: 80,
  },
  offer: {
    price: 70,
    description: "Je passe avec le furet électrique et la pompe. Débouchage complet du siphon et de la canalisation, test d'écoulement et nettoyage inclus. Intervention d'environ une heure.",
  },
  review: { rating: 5, comment: "Intervention rapide et très propre. Nizar a expliqué le problème et l'évier fonctionne parfaitement. Je recommande !" },
};
