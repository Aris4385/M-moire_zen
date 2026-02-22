// Stockage sécurisé
const Stockage = {
    obtenir: function(cle) {
        try { 
            const valeur = localStorage.getItem(cle);
            return valeur ? parseInt(valeur) : 1;
        } catch (e) { 
            console.warn("Stockage désactivé"); 
            return 1; 
        }
    },
    sauvegarder: function(cle, valeur) {
        try { 
            localStorage.setItem(cle, valeur); 
        } catch (e) { 
            console.warn("Stockage désactivé"); 
        }
    }
};

// Éléments DOM
const grilleContainer = document.getElementById('grille-container');
const niveauEl = document.getElementById('niveau');
const recordEl = document.getElementById('record');
const recordFinalEl = document.getElementById('record-final');
const niveauFinalEl = document.getElementById('niveau-final');
const ecranAccueil = document.getElementById('ecran-accueil');
const ecranGameOver = document.getElementById('ecran-game-over');

// NOUVEAU : Éléments du timer
const timerEl = document.getElementById('timer');
const timerBarre = document.getElementById('timer-barre');
const moduleTimer = document.getElementById('module-timer');

// Variables du jeu
let niveau = 1;
let tailleGrille = 3;
let motif = [];
let clicsUtilisateur = [];
let estVerrouille = true;
let record = Stockage.obtenir('recordMemoire');

// NOUVEAU : Variables du timer
let tempsRestant = 5;
let intervalTimer = null;
const TEMPS_MAX = 5; // 5 secondes par niveau

// Initialisation
recordEl.innerText = record;

// NOUVEAU : Fonction pour démarrer le timer
function demarrerTimer() {
    arreterTimer(); // Nettoie l'ancien timer s'il existe
    tempsRestant = TEMPS_MAX;
    timerEl.innerText = tempsRestant;
    timerBarre.style.width = '100%';
    moduleTimer.classList.remove('urgent', 'critique');
    
    intervalTimer = setInterval(() => {
        tempsRestant--;
        timerEl.innerText = tempsRestant;
        
        // Met à jour la barre de progression
        const pourcentage = (tempsRestant / TEMPS_MAX) * 100;
        timerBarre.style.width = pourcentage + '%';
        
        // Change le style selon le temps restant
        if (tempsRestant <= 2) {
            moduleTimer.classList.add('critique');
            moduleTimer.classList.remove('urgent');
        } else if (tempsRestant <= 3) {
            moduleTimer.classList.add('urgent');
            moduleTimer.classList.remove('critique');
        }
        
        // Effet de vibration pour les 3 dernières secondes
        if (tempsRestant <= 3 && navigator.vibrate) {
            navigator.vibrate(50);
        }
        
        // Temps écoulé → Game Over
        if (tempsRestant <= 0) {
            arreterTimer();
            
            // Montre les tuiles manquées
            const domTuiles = document.querySelectorAll('.tuile');
            motif.forEach(idx => {
                domTuiles[idx].classList.add('missed');
            });
            
            terminerPartie();
        }
    }, 1000);
}

// NOUVEAU : Fonction pour arrêter le timer
function arreterTimer() {
    if (intervalTimer) {
        clearInterval(intervalTimer);
        intervalTimer = null;
    }
}

function demarrerJeu() {
    niveau = 1;
    tailleGrille = 3;
    mettreAJourUI();
    
    ecranAccueil.classList.add('cache');
    ecranGameOver.classList.add('cache');
    
    demarrerNiveau();
}

function mettreAJourUI() {
    niveauEl.innerText = niveau;
    recordEl.innerText = record;
}

function demarrerNiveau() {
    clicsUtilisateur = [];
    motif = [];
    estVerrouille = true;
    grilleContainer.innerHTML = '';

    // La grille grandit tous les 3 niveaux
    if (niveau > 1 && niveau % 3 === 1) tailleGrille++;
    
    grilleContainer.style.gridTemplateColumns = `repeat(${tailleGrille}, 1fr)`;
    
    const totalTuiles = tailleGrille * tailleGrille;
    
    // Calcul du nombre de tuiles à mémoriser
    let tuilesAMemoriser;
    if (niveau <= 3) tuilesAMemoriser = 2;
    else if (niveau <= 6) tuilesAMemoriser = 3;
    else if (niveau <= 9) tuilesAMemoriser = 4;
    else tuilesAMemoriser = Math.min(5 + Math.floor(niveau / 4), totalTuiles - 1);

    // Création des tuiles
    for (let i = 0; i < totalTuiles; i++) {
        const tuile = document.createElement('div');
        tuile.classList.add('tuile');
        tuile.dataset.index = i;
        tuile.onclick = () => gererClic(i, tuile);
        grilleContainer.appendChild(tuile);
    }

    // Génération du motif aléatoire
    const positions = new Set();
    while(positions.size < tuilesAMemoriser) {
        positions.add(Math.floor(Math.random() * totalTuiles));
    }
    motif = Array.from(positions);

    // Afficher le motif
    setTimeout(() => {
        const domTuiles = document.querySelectorAll('.tuile');
        motif.forEach(idx => domTuiles[idx].classList.add('active'));

        // Cache le motif après 1.2 secondes et démarre le timer
        setTimeout(() => {
            domTuiles.forEach(t => t.classList.remove('active'));
            estVerrouille = false;
            demarrerTimer(); // NOUVEAU : Démarre le timer quand le joueur peut jouer
        }, 1200);
    }, 500);
}

function gererClic(index, elementTuile) {
    if (estVerrouille) return;
    if (clicsUtilisateur.includes(index)) return;
    
    if (motif.includes(index)) {
        // Succès
        elementTuile.classList.add('success');
        clicsUtilisateur.push(index);
        
        // Effet de vibration subtil (si supporté)
        if (navigator.vibrate) navigator.vibrate(20);
        
        // Bonus de temps pour chaque bonne tuile
        tempsRestant = Math.min(tempsRestant + 1, TEMPS_MAX); // Max 5 secondes
        timerEl.innerText = tempsRestant;
        timerBarre.style.width = (tempsRestant / TEMPS_MAX) * 100 + '%';
        
        if (clicsUtilisateur.length === motif.length) {
            estVerrouille = true;
            arreterTimer(); // NOUVEAU : Arrête le timer quand le niveau est réussi
            
            // Effet de réussite sur la grille
            grilleContainer.style.transition = 'box-shadow 0.3s';
            grilleContainer.style.boxShadow = '0 0 30px var(--success-glow)';
            
            setTimeout(() => {
                grilleContainer.style.boxShadow = 'none';
                niveau++;
                mettreAJourUI();
                demarrerNiveau();
            }, 800);
        }
    } else {
        // Erreur
        elementTuile.classList.add('error');
        
        // Effet de vibration erreur
        if (navigator.vibrate) navigator.vibrate([50, 30, 50]);
        
        // Montrer les tuiles manquées
        const domTuiles = document.querySelectorAll('.tuile');
        motif.forEach(idx => {
            if (!clicsUtilisateur.includes(idx)) {
                domTuiles[idx].classList.add('missed');
            }
        });
        
        arreterTimer(); // NOUVEAU : Arrête le timer en cas d'erreur
        terminerPartie();
    }
}

function terminerPartie() {
    estVerrouille = true;
    arreterTimer(); // NOUVEAU : Arrête le timer proprement
    
    // Mise à jour du record
    if (niveau > record) {
        record = niveau;
        Stockage.sauvegarder('recordMemoire', record);
        
        // Effet spécial pour nouveau record
        if (typeof confetti !== 'undefined') {
            confetti({
                particleCount: 100,
                spread: 70,
                origin: { y: 0.6 }
            });
        }
    }

    // Mise à jour des affichages
    niveauFinalEl.innerText = niveau;
    recordFinalEl.innerText = record;
    recordEl.innerText = record;

    // Animation de fin
    setTimeout(() => {
        ecranGameOver.classList.remove('cache');
        
        // Effet shake
        const conteneurJeu = document.querySelector('.conteneur-jeu');
        conteneurJeu.classList.remove('shake');
        void conteneurJeu.offsetWidth;
        conteneurJeu.classList.add('shake');
        
        // Enlève le shake après l'animation
        setTimeout(() => {
            conteneurJeu.classList.remove('shake');
        }, 500);
    }, 800);
}

// Nettoie le timer si on quitte la page
window.addEventListener('beforeunload', function() {
    arreterTimer();
});