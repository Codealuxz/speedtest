# Speed Test Multi-thread

Test de vitesse Internet haute précision utilisant des connexions multi-thread pour maximiser la fiabilité et la précision des mesures.

## Caractéristiques

- **Multi-threading**: Utilise plusieurs connexions simultanées (2-8 threads configurables) pour saturer la bande passante
- **Tests complets**: Ping, Jitter, Download et Upload
- **Interface moderne**: Design responsive et élégant
- **Temps réel**: Affichage des métriques en temps réel pendant les tests
- **Configurable**: Personnalisez le nombre de threads et la durée des tests
- **Statistiques détaillées**: Visualisez les données transférées et les statistiques de latence

## Installation

1. Installez les dépendances:
```bash
npm install
```

## Utilisation

1. Démarrez le serveur:
```bash
npm start
```

2. Ouvrez votre navigateur à l'adresse:
```
http://localhost:3000
```

3. Cliquez sur "Démarrer le test" pour lancer le test de vitesse

## Configuration

### Côté client (Interface)

- **Connexions simultanées**: Choisissez entre 2, 4, 6 ou 8 threads
- **Durée du test**: Configurez la durée (5, 10, 15 ou 20 secondes)

### Côté serveur

Modifiez les paramètres dans `server.js`:

```javascript
const PORT = process.env.PORT || 3000;  // Port du serveur
```

## Comment ça fonctionne

### Multi-threading

Le système utilise plusieurs connexions HTTP simultanées pour:

1. **Download Test**: Lance X threads qui téléchargent des données en parallèle
   - Chaque thread télécharge continuellement des données aléatoires
   - Les octets reçus sont comptabilisés en temps réel
   - La bande passante est calculée: (bytes × 8) / (temps × 1000000) = Mbps

2. **Upload Test**: Lance X threads qui uploadent des données en parallèle
   - Chaque thread génère et envoie des données aléatoires
   - Les octets envoyés sont comptabilisés
   - Même calcul de bande passante qu'en download

3. **Ping Test**: Mesure la latence avec plusieurs requêtes
   - 10 pings successifs pour obtenir une moyenne
   - Calcul du jitter (variation de latence)
   - Affichage des valeurs min/max

### Pourquoi le multi-threading ?

Les tests single-thread peuvent être limités par:
- La latence réseau (temps d'aller-retour)
- Les buffers TCP/IP
- Les limitations du navigateur

Le multi-threading permet de:
- Saturer complètement la bande passante disponible
- Obtenir des mesures plus précises et fiables
- Compenser les délais de traitement

## Technologies utilisées

- **Backend**: Node.js + Express
- **Frontend**: HTML5 + CSS3 + Vanilla JavaScript
- **API**: RESTful endpoints
- **Streaming**: Utilisation de streams pour les transferts de données

## Structure du projet

```
speedtest/
├── server.js           # Serveur Node.js avec endpoints API
├── package.json        # Dépendances et scripts
├── README.md          # Documentation
└── public/
    ├── index.html     # Interface utilisateur
    ├── style.css      # Styles CSS
    └── script.js      # Logique client multi-thread
```

## Endpoints API

- `GET /api/ping` - Test de latence
- `GET /api/download?size=X` - Téléchargement de données aléatoires
- `POST /api/upload` - Upload de données
- `GET /api/config` - Configuration du serveur

## Performance

- Génération de données aléatoires côté serveur avec crypto
- Streaming des données pour minimiser l'utilisation mémoire
- Pas de cache pour garantir des tests précis
- Calculs en temps réel sans bloquer l'UI

## Licence

MIT
