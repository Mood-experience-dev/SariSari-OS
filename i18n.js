// SariSari OS - language support (English, Hausa, French, Filipino)
// The page is translated in the browser. English text stays in the code;
// this file holds the Hausa and French versions.
// Strings that are not listed here simply stay in English.

import { TL, TL_HEADINGS } from "./i18n-tl.js";

const STORAGE_KEY = "sarisari_lang";

export const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "ha", name: "Hausa" },
  { code: "fr", name: "Français" },
  { code: "tl", name: "Filipino" }
];

function detectLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && LANGUAGES.some((item) => item.code === saved)) return saved;
  } catch (error) {
    // storage not available
  }

  const browser = String(navigator.language || "en").toLowerCase();
  if (browser.startsWith("ha")) return "ha";
  if (browser.startsWith("fr")) return "fr";
  if (browser.startsWith("fil") || browser.startsWith("tl")) return "tl";
  return "en";
}

const language = detectLanguage();

export function getLanguage() {
  return language;
}

export function setLanguage(code) {
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch (error) {
    // storage not available
  }
  window.location.reload();
}

// =====================================================
// DICTIONARY
// T(english, hausa, french)  - {0}, {1} are values that change
// =====================================================
const exact = new Map();
const templates = [];

function pick(en, ha, fr) {
  if (language === "ha") return ha;
  if (language === "fr") return fr;
  if (language === "tl") return TL[en];
  return undefined;
}

function T(en, ha, fr) {
  const value = pick(en, ha, fr);

  // no translation in this language: keep English
  if (value === undefined) return;

  if (/\{\d\}/.test(en)) {
    const parts = en.split(/(\{\d\})/);
    let literalLength = 0;

    const source = parts
      .map((part) => {
        if (/^\{\d\}$/.test(part)) return "([\\s\\S]+?)";
        literalLength += part.length;
        return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      })
      .join("");

    templates.push({
      regex: new RegExp("^" + source + "$"),
      value,
      literalLength
    });
  } else {
    exact.set(en, value);
  }
}

const H1 = new Map();

function Heading(en, ha, fr) {
  const value =
    language === "tl" ? TL_HEADINGS[en] : language === "ha" ? ha : fr;

  if (value !== undefined) H1.set(en, value);
}

if (language !== "en") {

  // ---------- Headings (word order differs, so whole heading is replaced) ----------
  Heading("About SariSari OS", "Game da <span>SariSari OS</span>", "À propos de <span>SariSari OS</span>");
  Heading("Create Your Account", "Ƙirƙiri<br> <span>Asusunka</span>", "Créez votre<br> <span>compte</span>");
  Heading("Contact Us", "Tuntuɓe <span>Mu</span>", "Contactez-<span>nous</span>");
  Heading("Customers Management", "Gudanar da <span>Abokan Ciniki</span>", "Gestion des <span>clients</span>");
  Heading("💳 Debt Management", "💳 Gudanar da <span>Bashi</span>", "💳 Gestion des <span>dettes</span>");
  Heading("💸 Expense Management", "💸 Gudanar da <span>Kashe-kashe</span>", "💸 Gestion des <span>dépenses</span>");
  Heading("Welcome to SariSari OS", "Barka da zuwa<br> <span>SariSari OS</span>", "Bienvenue sur<br> <span>SariSari OS</span>");
  Heading("Products & Stock", "Kaya <span>& Ajiya</span>", "Produits <span>& Stock</span>");
  Heading("Sales Receipt", "Rasit ɗin <span>Sayarwa</span>", "Reçu <span>de vente</span>");
  Heading("Sales History", "Tarihin <span>Sayarwa</span>", "Historique <span>des ventes</span>");
  Heading("Sales & POS", "Sayarwa <span>& POS</span>", "Ventes <span>& POS</span>");

  // ---------- Page titles ----------
  T("{0} | SariSari OS", "{0} | SariSari OS", "{0} | SariSari OS");
  T("Account", "Asusu", "Compte");
  T("Debts", "Bashi", "Dettes");
  T("Expenses", "Kashe-kashe", "Dépenses");
  T("Products", "Kaya", "Produits");
  T("Reports", "Rahotanni", "Rapports");
  T("Sales / POS", "Sayarwa / POS", "Ventes / POS");
  T("Contact Us", "Tuntuɓe Mu", "Contactez-nous");
  T("Customers", "Abokan Ciniki", "Clients");
  T("Dashboard", "Dashboard", "Tableau de bord");
  T("Sales History", "Tarihin Sayarwa", "Historique des ventes");
  T("Sales Receipt", "Rasit ɗin Sayarwa", "Reçu de vente");
  T("About SariSari OS", "Game da SariSari OS", "À propos de SariSari OS");

  // ---------- About / Contact / Home ----------
  T("← Home", "← Gida", "← Accueil");
  T("ABOUT THE PLATFORM", "GAME DA DANDALIN", "À PROPOS DE LA PLATEFORME");
  T("A practical store management system built for small shops and everyday retail operations.", "Tsarin gudanar da shago mai sauƙi, wanda aka yi don ƙananan shaguna da kasuwancin yau da kullum.", "Un système pratique de gestion de magasin conçu pour les petites boutiques et le commerce de détail au quotidien.");
  T("What SariSari OS Does", "Abin da SariSari OS ke yi", "Ce que fait SariSari OS");
  T("SariSari OS helps store owners track inventory, process sales (POS), issue receipts, manage customer credit/debts, record expenses, and view business reports in one place.", "SariSari OS yana taimaka wa masu shago su bibiyi kaya, su yi sayarwa (POS), su bayar da rasit, su sarrafa bashin abokan ciniki, su rubuta kashe-kashe, kuma su duba rahotannin kasuwanci a wuri guda.", "SariSari OS aide les commerçants à suivre leur stock, encaisser les ventes (POS), émettre des reçus, gérer les crédits et dettes des clients, enregistrer les dépenses et consulter les rapports d'activité au même endroit.");
  T("Built for Mobile & Everyday Use", "An yi shi don waya da amfanin yau da kullum", "Conçu pour le mobile et l'usage quotidien");
  T("Designed with responsive layouts and Progressive Web App (PWA) support so you can manage your store smoothly from your phone.", "An tsara shi don ya dace da kowane allo, kuma yana goyon bayan Progressive Web App (PWA), don ku iya sarrafa shagonku cikin sauƙi daga wayarku.", "Conçu avec des mises en page adaptatives et la prise en charge des Progressive Web Apps (PWA) pour gérer votre boutique facilement depuis votre téléphone.");
  T("Your Store, Your Control", "Shagonku, Ikonku", "Votre boutique, votre contrôle");
  T("Each store account is protected so your records remain organized and accessible to your authorized account.", "Ana kare kowane asusun shago don bayananku su kasance cikin tsari kuma asusunku kaɗai ne zai iya shiga.", "Chaque compte de boutique est protégé afin que vos données restent organisées et accessibles uniquement à votre compte autorisé.");
  T("About SariSari OS ↗", "Game da SariSari OS ↗", "À propos de SariSari OS ↗");
  T("Contact and support ↗", "Tuntuɓa da taimako ↗", "Contact et assistance ↗");
  T("Terms and conditions ↗", "Sharuɗɗa da ƙa'idoji ↗", "Conditions d'utilisation ↗");
  T("Privacy policy ↗", "Manufar sirri ↗", "Politique de confidentialité ↗");
  T("© 2026 SariSari OS. All rights reserved. Smart Store Management System for small businesses.", "© 2026 SariSari OS. An kiyaye duk haƙƙoƙi. Tsarin gudanar da shago mai wayo don ƙananan kasuwanci.", "© 2026 SariSari OS. Tous droits réservés. Système intelligent de gestion de magasin pour petites entreprises.");
  T("Smart Store Management System", "Tsarin Gudanar da Shago Mai Wayo", "Système intelligent de gestion de magasin");
  T("SUPPORT & INQUIRIES", "TAIMAKO DA TAMBAYOYI", "ASSISTANCE ET DEMANDES");
  T("Have questions, feedback, or need help with SariSari OS? Send us a message.", "Kuna da tambaya, shawara, ko kuna buƙatar taimako game da SariSari OS? Aiko mana da saƙo.", "Une question, un avis ou besoin d'aide avec SariSari OS ? Envoyez-nous un message.");
  T("📧 Email Support", "📧 Taimako ta Imel", "📧 Assistance par e-mail");
  T("📱 Phone / WhatsApp", "📱 Waya / WhatsApp", "📱 Téléphone / WhatsApp");
  T("🕒 Support Hours", "🕒 Lokutan Taimako", "🕒 Heures d'assistance");
  T("Monday – Saturday, 8:00 AM – 6:00 PM", "Litinin – Asabar, 8:00 na safe – 6:00 na yamma", "Lundi – Samedi, 8h00 – 18h00");
  T("Send a Message", "Aiko da Saƙo", "Envoyer un message");
  T("Your Name", "Sunanku", "Votre nom");
  T("Message", "Saƙo", "Message");
  T("How can we help you?", "Ta yaya za mu taimaka muku?", "Comment pouvons-nous vous aider ?");
  T("Send Message →", "Aika Saƙo →", "Envoyer le message →");
  T("Privacy & Policy", "Sirri da Manufa", "Confidentialité et politique");
  T("Open menu", "Buɗe menu", "Ouvrir le menu");
  T("📊 Dashboard", "📊 Dashboard", "📊 Tableau de bord");
  T("🔐 Login / Register", "🔐 Shiga / Yi Rajista", "🔐 Connexion / Inscription");
  T("📲 Install SariSari OS", "📲 Sanya SariSari OS", "📲 Installer SariSari OS");
  T("SMART STORE MANAGEMENT", "GUDANAR DA SHAGO MAI WAYO", "GESTION INTELLIGENTE DE BOUTIQUE");
  T("Manage your store. Track your sales. Grow your business.", "Sarrafa shagonku. Bibiyi sayarwarku. Ƙara bunƙasa kasuwancinku.", "Gérez votre boutique. Suivez vos ventes. Développez votre activité.");
  T("Get Started →", "Fara Yanzu →", "Commencer →");

  // ---------- Login / Register ----------
  T("YOUR STORE, YOUR CONTROL", "SHAGONKU, IKONKU", "VOTRE BOUTIQUE, VOTRE CONTRÔLE");
  T("Register to start managing your store.", "Yi rajista don fara sarrafa shagonku.", "Inscrivez-vous pour commencer à gérer votre boutique.");
  T("Login to manage your store.", "Shiga don sarrafa shagonku.", "Connectez-vous pour gérer votre boutique.");
  T("Full Name", "Cikakken Suna", "Nom complet");
  T("Enter your name", "Shigar da sunanku", "Entrez votre nom");
  T("Store Currency", "Kuɗin Shago", "Devise de la boutique");
  T("Email Address", "Adireshin Imel", "Adresse e-mail");
  T("Enter your email", "Shigar da imel ɗinku", "Entrez votre e-mail");
  T("Password", "Kalmar Sirri", "Mot de passe");
  T("Enter password", "Shigar da kalmar sirri", "Entrez le mot de passe");
  T("Create Account", "Ƙirƙiri Asusu", "Créer un compte");
  T("Already have an account?", "Kuna da asusu tuni?", "Vous avez déjà un compte ?");
  T("Don't have an account?", "Ba ku da asusu?", "Vous n'avez pas de compte ?");
  T("Login", "Shiga", "Connexion");
  T("Register", "Yi Rajista", "S'inscrire");
  T("No internet connection/Unstable connection", "Babu intanet ko intanet ɗin ba shi da ƙarfi", "Pas de connexion internet ou connexion instable");
  T("This email is already registered. Please login instead.", "An riga an yi rajista da wannan imel. Don Allah ku shiga.", "Cet e-mail est déjà enregistré. Veuillez vous connecter.");
  T("Please enter a valid email address.", "Don Allah shigar da adireshin imel mai inganci.", "Veuillez entrer une adresse e-mail valide.");
  T("Password should be at least 6 characters.", "Kalmar sirri ta zama aƙalla haruffa 6.", "Le mot de passe doit contenir au moins 6 caractères.");
  T("Invalid email or password.", "Imel ko kalmar sirri ba daidai ba ne.", "E-mail ou mot de passe invalide.");
  T("Something went wrong.", "Wani abu ya faru.", "Une erreur s'est produite.");
  T("Logging in...", "Ana shiga...", "Connexion en cours...");
  T("Creating account...", "Ana ƙirƙirar asusu...", "Création du compte...");
  T("Please wait...", "Don Allah ku jira...", "Veuillez patienter...");
  T("Creating...", "Ana ƙirƙira...", "Création...");
  T("Please enter your full name.", "Don Allah shigar da cikakken sunanku.", "Veuillez entrer votre nom complet.");

  // ---------- Dashboard ----------
  T("Logout", "Fita", "Déconnexion");
  T("← Dashboard", "← Dashboard", "← Tableau de bord");
  T("STORE MANAGEMENT", "GUDANAR DA SHAGO", "GESTION DU MAGASIN");
  T("Welcome,", "Barka da zuwa,", "Bienvenue,");
  T("Store Owner", "Mai Shago", "Propriétaire");
  T("Your store overview and management center.", "Taƙaitaccen bayanin shagonku da cibiyar gudanarwa.", "Vue d'ensemble et centre de gestion de votre boutique.");
  T("📦 Products", "📦 Kaya", "📦 Produits");
  T("Manage your inventory", "Sarrafa kayanku", "Gérez votre stock");
  T("Open Inventory →", "Buɗe Kaya →", "Ouvrir le stock →");
  T("🛒 Sales / POS", "🛒 Sayarwa / POS", "🛒 Ventes / POS");
  T("Record store sales", "Rubuta sayarwar shago", "Enregistrez les ventes");
  T("Open POS →", "Buɗe POS →", "Ouvrir le POS →");
  T("🧾 Sales History", "🧾 Tarihin Sayarwa", "🧾 Historique des ventes");
  T("View all store transactions", "Duba dukan hada-hadar shago", "Voir toutes les transactions");
  T("View Sales History →", "Duba Tarihin Sayarwa →", "Voir l'historique →");
  T("👥 Customers", "👥 Abokan Ciniki", "👥 Clients");
  T("Manage customers", "Sarrafa abokan ciniki", "Gérer les clients");
  T("Open Customers →", "Buɗe Abokan Ciniki →", "Ouvrir les clients →");
  T("💳 Debts Management", "💳 Gudanar da Bashi", "💳 Gestion des dettes");
  T("Manage customer debts and payments", "Sarrafa bashin abokan ciniki da biyansu", "Gérer les dettes et paiements des clients");
  T("Open Debts →", "Buɗe Bashi →", "Ouvrir les dettes →");
  T("💰 Expenses", "💰 Kashe-kashe", "💰 Dépenses");
  T("Record and manage store expenses", "Rubuta kuma sarrafa kashe-kashen shago", "Enregistrer et gérer les dépenses");
  T("Open Expenses →", "Buɗe Kashe-kashe →", "Ouvrir les dépenses →");
  T("📊 Reports", "📊 Rahotanni", "📊 Rapports");
  T("View business reports and financial performance", "Duba rahotannin kasuwanci da yanayin kuɗi", "Consulter les rapports et la performance financière");
  T("Open Reports →", "Buɗe Rahotanni →", "Ouvrir les rapports →");
  T("⚠️ Low Stock Alert", "⚠️ Gargaɗin Kayan da ke Ƙarewa", "⚠️ Alerte de stock faible");
  T("⚙️ Store Currency", "⚙️ Kuɗin Shago", "⚙️ Devise de la boutique");
  T("Choose the currency your shop uses.", "Zaɓi kuɗin da shagonku ke amfani da shi.", "Choisissez la devise de votre boutique.");
  T("Save Currency", "Adana Kuɗi", "Enregistrer la devise");
  T("🔴 OUT OF STOCK", "🔴 YA ƘARE", "🔴 RUPTURE DE STOCK");
  T("🟡 Only {0} left", "🟡 {0} kawai suka rage", "🟡 Plus que {0}");
  T("+ {0} more products need restocking.", "+ Ƙarin kaya {0} suna buƙatar sake ƙarawa.", "+ {0} autres produits à réapprovisionner.");
  T("Your account is active. Welcome to SariSari OS!", "Asusunku yana aiki. Barka da zuwa SariSari OS!", "Votre compte est actif. Bienvenue sur SariSari OS !");
  T("Unable to logout. Please try again.", "Ba a iya fita ba. Don Allah ku sake gwadawa.", "Déconnexion impossible. Veuillez réessayer.");
  T("Saving...", "Ana adanawa...", "Enregistrement...");
  T("Currency saved.", "An adana kuɗi.", "Devise enregistrée.");
  T("Could not save currency. Try again.", "Ba a iya adana kuɗi ba. Ku sake gwadawa.", "Impossible d'enregistrer la devise. Réessayez.");

  // ---------- Customers ----------
  T("Manage your store customers and their information.", "Sarrafa abokan cinikin shagonku da bayanansu.", "Gérez les clients de votre boutique et leurs informations.");
  T("Total Customers", "Jimillar Abokan Ciniki", "Total des clients");
  T("➕ Add New Customer", "➕ Ƙara Sabon Abokin Ciniki", "➕ Ajouter un client");
  T("Customer Full Name", "Cikakken Sunan Abokin Ciniki", "Nom complet du client");
  T("Enter customer name", "Shigar da sunan abokin ciniki", "Entrez le nom du client");
  T("Phone Number", "Lambar Waya", "Numéro de téléphone");
  T("Enter phone number", "Shigar da lambar waya", "Entrez le numéro de téléphone");
  T("Address (Optional)", "Adireshi (Zaɓi)", "Adresse (facultatif)");
  T("Enter customer address", "Shigar da adireshin abokin ciniki", "Entrez l'adresse du client");
  T("Save Customer", "Adana Abokin Ciniki", "Enregistrer le client");
  T("Cancel Edit", "Soke Gyara", "Annuler la modification");
  T("👥 My Customers", "👥 Abokan Cinikina", "👥 Mes clients");
  T("Loading customers...", "Ana ɗauko abokan ciniki...", "Chargement des clients...");
  T("Customers loaded successfully.", "An ɗauko abokan ciniki.", "Clients chargés.");
  T("No customers found yet.", "Babu abokin ciniki tukuna.", "Aucun client pour le moment.");
  T("Unable to load customers: {0}", "Ba a iya ɗauko abokan ciniki ba: {0}", "Impossible de charger les clients : {0}");
  T("No address provided", "Ba a bayar da adireshi ba", "Aucune adresse");
  T("✏️ Edit", "✏️ Gyara", "✏️ Modifier");
  T("🗑️ Delete", "🗑️ Share", "🗑️ Supprimer");
  T("Please enter customer name and phone number.", "Don Allah shigar da sunan abokin ciniki da lambar waya.", "Veuillez entrer le nom et le numéro de téléphone du client.");
  T("Please enter a valid phone number.", "Don Allah shigar da lambar waya mai inganci.", "Veuillez entrer un numéro de téléphone valide.");
  T("A customer with this phone number already exists: {0}", "Akwai abokin ciniki mai wannan lambar waya: {0}", "Un client avec ce numéro existe déjà : {0}");
  T("Customer updated successfully!", "An gyara abokin ciniki!", "Client mis à jour !");
  T("Customer added successfully!", "An ƙara abokin ciniki!", "Client ajouté !");
  T("Unable to save customer: {0}", "Ba a iya adana abokin ciniki ba: {0}", "Impossible d'enregistrer le client : {0}");
  T("✏️ Edit Customer", "✏️ Gyara Abokin Ciniki", "✏️ Modifier le client");
  T("Update Customer", "Sabunta Abokin Ciniki", "Mettre à jour le client");
  T("Are you sure you want to delete this customer?", "Kuna tabbata kuna so ku share wannan abokin ciniki?", "Voulez-vous vraiment supprimer ce client ?");
  T("Customer deleted successfully!", "An share abokin ciniki!", "Client supprimé !");
  T("Unable to delete customer: {0}", "Ba a iya share abokin ciniki ba: {0}", "Impossible de supprimer le client : {0}");

  // ---------- Debts ----------
  T("Manage customer debts and payments.", "Sarrafa bashin abokan ciniki da biyansu.", "Gérez les dettes et paiements des clients.");
  T("Total Debts", "Jimillar Bashi", "Total des dettes");
  T("Total Paid", "Jimillar da aka Biya", "Total payé");
  T("Remaining Balance", "Ragowar Kuɗi", "Solde restant");
  T("Customers Owing", "Masu Bashi", "Clients débiteurs");
  T("➕ Record New Debt", "➕ Rubuta Sabon Bashi", "➕ Enregistrer une dette");
  T("Customer Name", "Sunan Abokin Ciniki", "Nom du client");
  T("Customer phone number", "Lambar wayar abokin ciniki", "Numéro de téléphone du client");
  T("Debt Amount (₦)", "Adadin Bashi (₦)", "Montant de la dette (₦)");
  T("Enter debt amount", "Shigar da adadin bashi", "Entrez le montant de la dette");
  T("Description", "Bayani", "Description");
  T("What did the customer buy?", "Me abokin ciniki ya saya?", "Qu'a acheté le client ?");
  T("Save Debt", "Adana Bashi", "Enregistrer la dette");
  T("📋 Customer Debts", "📋 Bashin Abokan Ciniki", "📋 Dettes des clients");
  T("Loading debts...", "Ana ɗauko bashi...", "Chargement des dettes...");
  T("📜 Payment History", "📜 Tarihin Biyan Bashi", "📜 Historique des paiements");
  T("View all customer debt payments.", "Duba dukan biyan bashin abokan ciniki.", "Voir tous les paiements de dettes des clients.");
  T("Please enter valid debt information.", "Don Allah shigar da ingantaccen bayanin bashi.", "Veuillez entrer des informations de dette valides.");
  T("Saving debt...", "Ana adana bashi...", "Enregistrement de la dette...");
  T("Unpaid", "Ba a Biya ba", "Impayé");
  T("Debt added successfully!", "An ƙara bashi!", "Dette ajoutée !");
  T("Error: {0}", "Kuskure: {0}", "Erreur : {0}");
  T("Voided", "An Soke", "Annulé");
  T("Debt: {0}", "Bashi: {0}", "Dette : {0}");
  T("Paid: {0}", "An biya: {0}", "Payé : {0}");
  T("Remaining: {0}", "Ragowa: {0}", "Restant : {0}");
  T("Status: {0}", "Matsayi: {0}", "Statut : {0}");
  T("💰 Record Payment", "💰 Rubuta Biya", "💰 Enregistrer un paiement");
  T("🚫 Voided (sale cancelled)", "🚫 An soke (an soke sayarwa)", "🚫 Annulé (vente annulée)");
  T("✅ Fully Paid", "✅ An Biya Duka", "✅ Entièrement payé");
  T("Remaining Balance: {0}", "Ragowar Kuɗi: {0}", "Solde restant : {0}");
  T("Enter payment amount:", "Shigar da adadin biya:", "Entrez le montant du paiement :");
  T("Debts loaded successfully.", "An ɗauko bashi.", "Dettes chargées.");
  T("Error loading debts: {0}", "Kuskure wajen ɗauko bashi: {0}", "Erreur de chargement des dettes : {0}");
  T("Please enter a valid payment amount.", "Don Allah shigar da adadin biya mai inganci.", "Veuillez entrer un montant de paiement valide.");
  T("Debt record not found.", "Ba a sami rikodin bashi ba.", "Dette introuvable.");
  T("This debt has already been fully paid.", "An riga an biya wannan bashi duka.", "Cette dette est déjà entièrement payée.");
  T("Payment cannot exceed the remaining balance.", "Biya ba zai wuce ragowar kuɗi ba.", "Le paiement ne peut pas dépasser le solde restant.");
  T("Paid", "An Biya", "Payé");
  T("Partially Paid", "An Biya Ɗan Kaɗan", "Partiellement payé");
  T("Payment recorded successfully!", "An rubuta biyan!", "Paiement enregistré !");
  T("Payment failed: {0}", "Biyan bai yi nasara ba: {0}", "Échec du paiement : {0}");
  T("📅 Date unavailable", "📅 Babu kwanan wata", "📅 Date indisponible");
  T("Total Payments: {0} | Total Amount: {1}", "Jimillar Biyan: {0} | Jimillar Kuɗi: {1}", "Total des paiements : {0} | Montant total : {1}");
  T("Error loading payment history: {0}", "Kuskure wajen ɗauko tarihin biyan: {0}", "Erreur de chargement de l'historique : {0}");
  T("🛍️ Credit sale: {0}", "🛍️ Sayarwar bashi: {0}", "🛍️ Vente à crédit : {0}");

  // ---------- Expenses ----------
  T("Track and manage your store expenses.", "Bibiya kuma sarrafa kashe-kashen shagonku.", "Suivez et gérez les dépenses de votre boutique.");
  T("Total Expenses", "Jimillar Kashe-kashe", "Total des dépenses");
  T("This Month", "Wannan Watan", "Ce mois-ci");
  T("Total Records", "Jimillar Rikodi", "Total des enregistrements");
  T("Last Expense", "Kashe-kashen Ƙarshe", "Dernière dépense");
  T("➕ Record New Expense", "➕ Rubuta Sabon Kashe-kashe", "➕ Enregistrer une dépense");
  T("Expense Category", "Nau'in Kashe-kashe", "Catégorie de dépense");
  T("Select Category", "Zaɓi Nau'i", "Choisir une catégorie");
  T("Electricity", "Wutar Lantarki", "Électricité");
  T("Transport", "Sufuri", "Transport");
  T("Shop Rent", "Hayar Shago", "Loyer du magasin");
  T("Staff Salary", "Albashin Ma'aikata", "Salaire du personnel");
  T("Water", "Ruwa", "Eau");
  T("Maintenance", "Gyara da Kulawa", "Maintenance");
  T("Other", "Wani", "Autre");
  T("Amount (₦)", "Adadi (₦)", "Montant (₦)");
  T("Enter expense amount", "Shigar da adadin kashe-kashen", "Entrez le montant de la dépense");
  T("Enter expense details", "Shigar da bayanin kashe-kashen", "Entrez les détails de la dépense");
  T("Expense Date", "Ranar Kashe-kashe", "Date de la dépense");
  T("Save Expense", "Adana Kashe-kashe", "Enregistrer la dépense");
  T("📋 Expense History", "📋 Tarihin Kashe-kashe", "📋 Historique des dépenses");
  T("Loading expenses...", "Ana ɗauko kashe-kashe...", "Chargement des dépenses...");
  T("💸 {0}", "💸 {0}", "💸 {0}");
  T("Please enter valid expense details.", "Don Allah shigar da ingantaccen bayanin kashe-kashe.", "Veuillez entrer des détails de dépense valides.");
  T("Saving expense...", "Ana adana kashe-kashe...", "Enregistrement de la dépense...");
  T("Expense added successfully!", "An ƙara kashe-kashe!", "Dépense ajoutée !");
  T("Expenses loaded successfully.", "An ɗauko kashe-kashe.", "Dépenses chargées.");
  T("Error loading expenses: {0}", "Kuskure wajen ɗauko kashe-kashe: {0}", "Erreur de chargement des dépenses : {0}");
  T("Enter new expense amount:", "Shigar da sabon adadin kashe-kashe:", "Entrez le nouveau montant :");
  T("Please enter a valid amount.", "Don Allah shigar da adadi mai inganci.", "Veuillez entrer un montant valide.");
  T("Enter new description:", "Shigar da sabon bayani:", "Entrez la nouvelle description :");
  T("Enter expense date (YYYY-MM-DD):", "Shigar da ranar kashe-kashe (YYYY-MM-DD):", "Entrez la date de la dépense (YYYY-MM-DD) :");
  T("Please enter a real date in YYYY-MM-DD format.", "Don Allah shigar da ainihin rana a tsarin YYYY-MM-DD.", "Veuillez entrer une vraie date au format YYYY-MM-DD.");
  T("Description cannot be empty.", "Bayani ba zai iya zama babu komai ba.", "La description ne peut pas être vide.");
  T("Expense updated successfully!", "An gyara kashe-kashe!", "Dépense mise à jour !");
  T("Update failed: {0}", "Gyaran bai yi nasara ba: {0}", "Échec de la mise à jour : {0}");
  T("Are you sure you want to delete this expense?", "Kuna tabbata kuna so ku share wannan kashe-kashe?", "Voulez-vous vraiment supprimer cette dépense ?");
  T("Expense deleted successfully!", "An share kashe-kashe!", "Dépense supprimée !");
  T("Delete failed: {0}", "Sharewar bai yi nasara ba: {0}", "Échec de la suppression : {0}");

  // ---------- Products ----------
  T("← Back", "← Koma", "← Retour");
  T("INVENTORY MANAGEMENT", "GUDANAR DA KAYA", "GESTION DU STOCK");
  T("Manage your store products, prices and stock quantities.", "Sarrafa kayan shagonku, farashi da adadin kayan.", "Gérez les produits, les prix et les quantités en stock.");
  T("Total Products", "Jimillar Kaya", "Total des produits");
  T("Total Stock Units", "Jimillar Adadin Kaya", "Total des unités en stock");
  T("+ Add New Product", "+ Ƙara Sabon Kaya", "+ Ajouter un produit");
  T("Product Name", "Sunan Kaya", "Nom du produit");
  T("e.g. Rice", "misali Shinkafa", "ex. Riz");
  T("Category", "Nau'i", "Catégorie");
  T("e.g. Food", "misali Abinci", "ex. Alimentation");
  T("Cost Price (₦)", "Farashin Saye (₦)", "Prix d'achat (₦)");
  T("Purchase price", "Farashin saye", "Prix d'achat");
  T("Selling Price (₦)", "Farashin Sayarwa (₦)", "Prix de vente (₦)");
  T("Selling price", "Farashin sayarwa", "Prix de vente");
  T("Stock Quantity", "Adadin Kaya", "Quantité en stock");
  T("Available quantity", "Adadin da ke akwai", "Quantité disponible");
  T("+ Add Product", "+ Ƙara Kaya", "+ Ajouter le produit");
  T("My Products", "Kayana", "Mes produits");
  T("Your products will appear here.", "Kayanku za su bayyana a nan.", "Vos produits apparaîtront ici.");
  T("Please login first.", "Don Allah ku shiga tukuna.", "Veuillez vous connecter d'abord.");
  T("Please fill all fields.", "Don Allah ku cika dukan filayen.", "Veuillez remplir tous les champs.");
  T("Please enter valid prices and stock quantity.", "Don Allah shigar da ingantattun farashi da adadin kaya.", "Veuillez entrer des prix et une quantité valides.");
  T("Saving product...", "Ana adana kaya...", "Enregistrement du produit...");
  T("Product added successfully!", "An ƙara kaya!", "Produit ajouté !");
  T("Unable to save product: {0}", "Ba a iya adana kaya ba: {0}", "Impossible d'enregistrer le produit : {0}");
  T("Enter Product Name:", "Shigar da Sunan Kaya:", "Entrez le nom du produit :");
  T("Enter Category:", "Shigar da Nau'i:", "Entrez la catégorie :");
  T("Enter Cost Price:", "Shigar da Farashin Saye:", "Entrez le prix d'achat :");
  T("Enter Selling Price:", "Shigar da Farashin Sayarwa:", "Entrez le prix de vente :");
  T("Enter Stock Quantity:", "Shigar da Adadin Kaya:", "Entrez la quantité en stock :");
  T("Product name and category are required.", "Ana buƙatar sunan kaya da nau'i.", "Le nom et la catégorie du produit sont obligatoires.");
  T("Updating product...", "Ana gyara kaya...", "Mise à jour du produit...");
  T("Product updated successfully!", "An gyara kaya!", "Produit mis à jour !");
  T("Unable to update product: {0}", "Ba a iya gyara kaya ba: {0}", "Impossible de mettre à jour le produit : {0}");
  T("Are you sure you want to delete {0}?", "Kuna tabbata kuna so ku share {0}?", "Voulez-vous vraiment supprimer {0} ?");
  T("Deleting product...", "Ana share kaya...", "Suppression du produit...");
  T("Product deleted successfully!", "An share kaya!", "Produit supprimé !");
  T("Unable to delete product: {0}", "Ba a iya share kaya ba: {0}", "Impossible de supprimer le produit : {0}");
  T("No products yet. Add your first product.", "Babu kaya tukuna. Ƙara kayanku na farko.", "Aucun produit pour le moment. Ajoutez votre premier produit.");
  T("Category: {0}", "Nau'i: {0}", "Catégorie : {0}");
  T("Cost Price: {0}", "Farashin Saye: {0}", "Prix d'achat : {0}");
  T("Selling Price: {0}", "Farashin Sayarwa: {0}", "Prix de vente : {0}");
  T("Stock Quantity: {0}", "Adadin Kaya: {0}", "Quantité en stock : {0}");
  T("🟡 LOW STOCK", "🟡 KAYA SUN YI KAƊAN", "🟡 STOCK FAIBLE");
  T("🟢 IN STOCK", "🟢 AKWAI KAYA", "🟢 EN STOCK");
  T("Unable to load products: {0}", "Ba a iya ɗauko kaya ba: {0}", "Impossible de charger les produits : {0}");

  // ---------- Receipt ----------
  T("← Sales History", "← Tarihin Sayarwa", "← Historique des ventes");
  T("Loading receipt...", "Ana ɗauko rasit...", "Chargement du reçu...");
  T("Store Sales Receipt", "Rasit ɗin Sayarwar Shago", "Reçu de vente");
  T("Thank you for your patronage!", "Mun gode da ciniki da mu!", "Merci de votre confiance !");
  T("🖨️ Print / Save PDF", "🖨️ Buga / Adana PDF", "🖨️ Imprimer / Enregistrer en PDF");
  T("Receipt ID is missing.", "Babu lambar rasit.", "L'identifiant du reçu est manquant.");
  T("Receipt not found.", "Ba a sami rasit ba.", "Reçu introuvable.");
  T("Receipt loaded successfully.", "An ɗauko rasit.", "Reçu chargé.");
  T("Date unavailable", "Babu kwanan wata", "Date indisponible");
  T("Receipt No: {0}", "Lambar Rasit: {0}", "N° de reçu : {0}");
  T("Date: {0}", "Kwanan wata: {0}", "Date : {0}");
  T("Payment Method: {0}", "Hanyar Biya: {0}", "Mode de paiement : {0}");
  T("Unknown", "Ba a sani ba", "Inconnu");
  T("Credit", "Bashi", "Crédit");
  T("Cash", "Kuɗi Hannu", "Espèces");
  T("Transfer", "Aikawa", "Virement");
  T("POS", "POS", "POS");
  T("Customer: {0}", "Abokin Ciniki: {0}", "Client : {0}");
  T("VOID - Reason: {0}", "AN SOKE - Dalili: {0}", "ANNULÉ - Motif : {0}");
  T("Items Purchased", "Kayan da aka Saya", "Articles achetés");
  T("Total: {0}", "Jimilla: {0}", "Total : {0}");
  T("Amount Received: {0}", "Kuɗin da aka Karɓa: {0}", "Montant reçu : {0}");
  T("Change: {0}", "Canji: {0}", "Monnaie rendue : {0}");
  T("Deposit Paid: {0}", "Ajiyar da aka Biya: {0}", "Acompte versé : {0}");
  T("Balance Owed: {0}", "Ragowar Bashi: {0}", "Solde dû : {0}");
  T("Unable to load receipt: {0}", "Ba a iya ɗauko rasit ba: {0}", "Impossible de charger le reçu : {0}");

  // ---------- Reports ----------
  T("BUSINESS ANALYTICS", "BINCIKEN KASUWANCI", "ANALYSE DE L'ACTIVITÉ");
  T("📊 Business Reports", "📊 Rahotannin Kasuwanci", "📊 Rapports d'activité");
  T("Monitor your store performance and financial activity.", "Bibiyi yadda shagonku ke tafiya da harkokin kuɗi.", "Suivez la performance et l'activité financière de votre boutique.");
  T("💰 Total Sales", "💰 Jimillar Sayarwa", "💰 Total des ventes");
  T("💸 Total Expenses", "💸 Jimillar Kashe-kashe", "💸 Total des dépenses");
  T("📈 Net Profit", "📈 Ribar Gaske", "📈 Bénéfice net");
  T("🧾 Transactions", "🧾 Hada-hadar", "🧾 Transactions");
  T("📅 Report Period", "📅 Lokacin Rahoto", "📅 Période du rapport");
  T("Select Period", "Zaɓi Lokaci", "Choisir la période");
  T("Today", "Yau", "Aujourd'hui");
  T("This Week", "Wannan Mako", "Cette semaine");
  T("This Year", "Wannan Shekara", "Cette année");
  T("All Time", "Duka Lokaci", "Depuis le début");
  T("📋 Financial Summary", "📋 Taƙaitaccen Bayanin Kuɗi", "📋 Résumé financier");
  T("Sales Revenue:", "Kuɗin Sayarwa:", "Chiffre d'affaires :");
  T("Expenses:", "Kashe-kashe:", "Dépenses :");
  T("Net Profit:", "Ribar Gaske:", "Bénéfice net :");
  T("Note: some older sales have no cost price, so profit may be higher than the real figure.", "Lura: wasu tsofaffin sayarwa ba su da farashin saye, don haka riba na iya yi fiye da ainihin adadi.", "Remarque : certaines anciennes ventes n'ont pas de prix d'achat, le bénéfice peut donc être supérieur à la réalité.");
  T("Reports updated successfully.", "An sabunta rahotanni.", "Rapports mis à jour.");
  T("Loading reports...", "Ana ɗauko rahotanni...", "Chargement des rapports...");
  T("Unable to load sales reports: {0}", "Ba a iya ɗauko rahotannin sayarwa ba: {0}", "Impossible de charger les rapports de ventes : {0}");
  T("Unable to load expense reports: {0}", "Ba a iya ɗauko rahotannin kashe-kashe ba: {0}", "Impossible de charger les rapports de dépenses : {0}");

  // ---------- Sales history ----------
  T("View and manage your store transactions.", "Duba kuma sarrafa hada-hadar shagonku.", "Consultez et gérez les transactions de votre boutique.");
  T("Total Sales", "Jimillar Sayarwa", "Total des ventes");
  T("Total Revenue", "Jimillar Kuɗin Shiga", "Chiffre d'affaires total");
  T("🧾 Transaction Records", "🧾 Rikodin Hada-hadar", "🧾 Historique des transactions");
  T("Loading sales history...", "Ana ɗauko tarihin sayarwa...", "Chargement de l'historique...");
  T("No sales records found yet.", "Babu rikodin sayarwa tukuna.", "Aucune vente enregistrée pour le moment.");
  T("Showing the latest 100 sales.", "Ana nuna sayarwa 100 na ƙarshe.", "Affichage des 100 dernières ventes.");
  T("Sales records loaded successfully.", "An ɗauko rikodin sayarwa.", "Historique des ventes chargé.");
  T("🧾 Completed Sale", "🧾 Sayarwar da aka Kammala", "🧾 Vente terminée");
  T("Payment: {0}", "Biya: {0}", "Paiement : {0}");
  T("Products sold:", "Kayan da aka sayar:", "Produits vendus :");
  T("🧾 View Receipt", "🧾 Duba Rasit", "🧾 Voir le reçu");
  T("👤 Customer: {0}", "👤 Abokin Ciniki: {0}", "👤 Client : {0}");
  T("Balance owed (Debt): {0}", "Ragowar bashi: {0}", "Solde dû (dette) : {0}");
  T("Reason: {0}", "Dalili: {0}", "Motif : {0}");
  T("↩️ Void / Refund", "↩️ Soke / Mayar da Kuɗi", "↩️ Annuler / Rembourser");
  T("Unable to load sales history: {0}", "Ba a iya ɗauko tarihin sayarwa ba: {0}", "Impossible de charger l'historique : {0}");
  T("Reason for voiding this sale:", "Dalilin soke wannan sayarwa:", "Motif de l'annulation de cette vente :");
  T("Please enter a reason.", "Don Allah shigar da dalili.", "Veuillez entrer un motif.");
  T("Void this sale?", "Za a soke wannan sayarwa?", "Annuler cette vente ?");
  T("• Products will be returned to stock.", "• Za a mayar da kayan cikin ajiya.", "• Les produits seront remis en stock.");
  T("• The linked debt will be cancelled.", "• Za a soke bashin da ke haɗe da ita.", "• La dette liée sera annulée.");
  T("• Refund to customer: {0}", "• Kuɗin da za a mayar wa abokin ciniki: {0}", "• Remboursement au client : {0}");
  T("Sale not found.", "Ba a sami sayarwar ba.", "Vente introuvable.");
  T("Completed", "An Kammala", "Terminée");
  T("This sale has already been voided.", "An riga an soke wannan sayarwa.", "Cette vente a déjà été annulée.");
  T("The customer has already paid part of this credit. This sale cannot be voided.", "Abokin ciniki ya riga ya biya wani ɓangare na wannan bashi. Ba za a iya soke wannan sayarwa ba.", "Le client a déjà payé une partie de ce crédit. Cette vente ne peut pas être annulée.");
  T("Sale voided. Stock restored. Refund: {0}", "An soke sayarwa. An mayar da kaya. Kuɗin da za a mayar: {0}", "Vente annulée. Stock rétabli. Remboursement : {0}");
  T("Void failed: {0}", "Sokewar bai yi nasara ba: {0}", "Échec de l'annulation : {0}");

  // ---------- Premium plan ----------
  T("🔒 Premium feature", "🔒 Fasali na biya", "🔒 Fonction premium");
  T("{0} is a premium feature. Subscribe to unlock it.", "{0} fasali ne na biya. Ku yi rajistar biya don buɗe shi.", "{0} est une fonction premium. Abonnez-vous pour la débloquer.");
  T("⭐ Upgrade now", "⭐ Haɓaka yanzu", "⭐ Passer à Premium");
  T("← Back to Dashboard", "← Koma Dashboard", "← Retour au tableau de bord");
  T("Receipts", "Rasit", "Reçus");
  T("⭐ Your Plan", "⭐ Shirinku", "⭐ Votre abonnement");
  T("Free plan. Receipts, Customers and Expenses are locked.", "Shirin kyauta. An kulle Rasit, Abokan Ciniki da Kashe-kashe.", "Offre gratuite. Reçus, clients et dépenses sont verrouillés.");
  T("✅ Premium active until {0}", "✅ Shirin biya yana aiki har {0}", "✅ Premium actif jusqu'au {0}");
  T("⭐ Upgrade / Renew", "⭐ Haɓaka / Sabunta", "⭐ Passer à Premium / Renouveler");
  T("Unlock receipts, customers and expenses for your shop.", "Buɗe rasit, abokan ciniki da kashe-kashe na shagonku.", "Débloquez les reçus, les clients et les dépenses de votre boutique.");
  T("Your plan", "Shirinku", "Votre offre");
  T("Free", "Kyauta", "Gratuit");
  T("Premium", "Premium", "Premium");
  T("Valid until", "Yana aiki har", "Valable jusqu'au");
  T("What you unlock", "Abin da za ku buɗe", "Ce que vous débloquez");
  T("🧾 Print and share receipts", "🧾 Buga da raba rasit", "🧾 Imprimer et partager les reçus");
  T("👥 Manage customers", "👥 Sarrafa abokan ciniki", "👥 Gérer les clients");
  T("💸 Record expenses", "💸 Rubuta kashe-kashe", "💸 Enregistrer les dépenses");
  T("Choose a plan", "Zaɓi shiri", "Choisir une offre");
  T("Monthly", "Wata-wata", "Mensuel");
  T("Yearly", "Shekara-shekara", "Annuel");
  T("💳 Pay now", "💳 Biya yanzu", "💳 Payer maintenant");
  T("How to pay", "Yadda ake biya", "Comment payer");
  T("After paying, send your payment details below so we can activate your plan.", "Bayan kun biya, ku aiko da bayanin biyan a ƙasa don mu kunna shirinku.", "Après le paiement, envoyez les détails ci-dessous pour que nous activions votre offre.");
  T("Payment reference / note", "Lambar biya / bayani", "Référence / note de paiement");
  T("e.g. transfer name or transaction ID", "misali sunan mai aikawa ko lambar ciniki", "ex. nom du virement ou ID de transaction");
  T("Send payment request", "Aika buƙatar biya", "Envoyer la demande de paiement");
  T("📋 My payment requests", "📋 Buƙatun biyana", "📋 Mes demandes de paiement");
  T("No payment requests yet.", "Babu buƙatar biya tukuna.", "Aucune demande de paiement.");
  T("Pending", "Ana jira", "En attente");
  T("Approved", "An amince", "Approuvé");
  T("Rejected", "An ƙi", "Rejeté");
  T("Request sent. We will activate your plan after confirming your payment.", "An aika buƙatar. Za mu kunna shirinku bayan mun tabbatar da biyan.", "Demande envoyée. Nous activerons votre offre après confirmation du paiement.");
  T("Please enter your payment reference.", "Don Allah shigar da lambar biyanku.", "Veuillez entrer votre référence de paiement.");
  T("Use the payment details below to pay.", "Ku yi amfani da bayanin biyan da ke ƙasa don biya.", "Utilisez les informations de paiement ci-dessous pour payer.");
  T("💬 Send proof on WhatsApp", "💬 Aika shaida ta WhatsApp", "💬 Envoyer la preuve sur WhatsApp");
  T("Unable to send request: {0}", "Ba a iya aika buƙatar ba: {0}", "Impossible d'envoyer la demande : {0}");
  T("Plan: {0}", "Shiri: {0}", "Offre : {0}");
  T("Reference: {0}", "Lambar biya: {0}", "Référence : {0}");
  T("Loading...", "Ana ɗauko...", "Chargement...");
  T("Premium Plan", "Shirin Biya", "Offre Premium");
  Heading("⭐ Premium Plan", "⭐ Shirin <span>Biya</span>", "⭐ Offre <span>Premium</span>");

  // ---------- AI assistant ----------
  T("🤖 AI Assistant", "🤖 Mataimakin AI", "🤖 Assistant IA");
  T("Ask business questions and get advice for your shop", "Yi tambayoyin kasuwanci ku sami shawara don shagonku", "Posez des questions et recevez des conseils pour votre boutique");
  T("Open Assistant →", "Buɗe Mataimaki →", "Ouvrir l'assistant →");
  T("AI Assistant", "Mataimakin AI", "Assistant IA");
  T("Ask about your business, sales, stock, debts or how to grow your shop.", "Ku tambaya game da kasuwancinku, sayarwa, kaya, bashi ko yadda za ku bunƙasa shagonku.", "Posez des questions sur votre activité, vos ventes, votre stock, vos dettes ou comment développer votre boutique.");
  T("Type your question...", "Rubuta tambayarku...", "Écrivez votre question...");
  T("Send", "Aika", "Envoyer");
  T("How can I increase my profit?", "Ta yaya zan ƙara ribata?", "Comment augmenter mon bénéfice ?");
  T("Which products are low on stock?", "Wane kaya ne suka yi kaɗan?", "Quels produits sont presque épuisés ?");
  T("Who owes me money?", "Wa ke bina bashi?", "Qui me doit de l'argent ?");
  T("Give me a 7-day plan to grow my sales", "Ba ni shirin kwanaki 7 don ƙara sayarwata", "Donnez-moi un plan de 7 jours pour augmenter mes ventes");
  T("Premium plan is required.", "Ana buƙatar shirin Premium.", "Une offre Premium est requise.");
  T("Daily limit reached. Try again tomorrow.", "Kun kai iyakar yau. Ku sake gwadawa gobe.", "Limite quotidienne atteinte. Réessayez demain.");
  T("The assistant is not available right now.", "Mataimakin ba ya samuwa yanzu.", "L'assistant n'est pas disponible pour le moment.");
  T("Questions left today: {0}", "Tambayoyin da suka rage yau: {0}", "Questions restantes aujourd'hui : {0}");
  Heading("🤖 AI Assistant", "🤖 Mataimakin <span>AI</span>", "🤖 Assistant <span>IA</span>");

  T("The assistant is busy. Try again in a minute.", "Mataimakin yana aiki da yawa. Ku sake gwadawa nan da minti ɗaya.", "L'assistant est occupé. Réessayez dans une minute.");

  // ---------- About page ----------
  T("Smart Tools for Your Shop", "Kayan Aiki Masu Wayo Don Shagonku", "Des outils intelligents pour votre boutique");
  T("Get low-stock alerts, record credit sales that go straight into debts, void a wrong sale and bring the stock back, and see profit and expense reports.", "Ku sami gargaɗin kaya da ke ƙarewa, ku rubuta sayarwar bashi da ke shiga Bashi kai tsaye, ku soke sayarwa mara kyau don kaya su dawo, kuma ku ga rahoton riba da kashe-kashe.", "Recevez des alertes de stock faible, enregistrez des ventes à crédit qui vont directement dans les dettes, annulez une vente erronée pour remettre le stock, et consultez les rapports de bénéfices et de dépenses.");
  T("AI Business Assistant", "Mataimakin AI na Kasuwanci", "Assistant IA pour votre activité");
  T("Premium shop owners can ask the built-in AI Assistant business questions and get advice based on their own shop numbers. AI answers are suggestions, so please check important figures.", "Masu shago na Premium za su iya yi wa Mataimakin AI da ke cikin app tambayoyin kasuwanci, su sami shawara bisa lambobin shagonsu. Amsoshin AI shawara ne kawai, don haka ku duba muhimman lambobi.", "Les commerçants Premium peuvent poser des questions à l'assistant IA intégré et recevoir des conseils basés sur les chiffres de leur boutique. Les réponses de l'IA sont des suggestions : vérifiez toujours les chiffres importants.");
  T("Free and Premium", "Kyauta da Premium", "Gratuit et Premium");
  T("Start free with sales, stock, debts and reports. Premium adds receipts, customer records, expense tracking and the AI Assistant.", "Ku fara kyauta da sayarwa, kaya, bashi da rahoto. Premium yana ƙara rasit, rijistar abokan ciniki, kashe-kashe da Mataimakin AI.", "Commencez gratuitement avec les ventes, le stock, les dettes et les rapports. Premium ajoute les reçus, les fiches clients, le suivi des dépenses et l'assistant IA.");
  T("Works Where You Are", "Yana Aiki A Duk Inda Kuke", "Fonctionne où que vous soyez");
  T("Use SariSari OS in English, Hausa, French or Filipino, and choose the currency your shop uses. The app keeps working when the internet drops and syncs when it returns.", "Ku yi amfani da SariSari OS da Turanci, Hausa, Faransanci ko Filipino, kuma ku zaɓi kuɗin da shagonku ke amfani da shi. App ɗin yana ci gaba da aiki idan intanet ya ɓace, kuma yana aikawa bayanai idan ya dawo.", "Utilisez SariSari OS en anglais, haoussa, français ou filipino, et choisissez la devise de votre boutique. L'application continue de fonctionner quand internet coupe et se synchronise au retour de la connexion.");

  // ---------- Paystack payment ----------
  T("Opening payment page...", "Ana buɗe shafin biya...", "Ouverture de la page de paiement...");
  T("Payment received. Your plan will activate in a moment.", "An karɓi biyan. Za a kunna shirinku nan ba da daɗewa ba.", "Paiement reçu. Votre offre sera activée dans un instant.");
  T("Premium is now active. Thank you!", "Premium yana aiki yanzu. Mun gode!", "Premium est maintenant actif. Merci !");
  T("Unable to start payment: {0}", "Ba a iya fara biya ba: {0}", "Impossible de démarrer le paiement : {0}");

  // ---------- Offline ----------
  T("📴 Offline mode - changes will sync when internet returns.", "📴 Babu intanet - za a aika canje-canjen idan intanet ya dawo.", "📴 Mode hors ligne - les modifications seront synchronisées au retour d'internet.");
  T("This action needs an internet connection.", "Wannan aikin yana buƙatar intanet.", "Cette action nécessite une connexion internet.");
  T("Sale saved on this device. It will sync when internet returns.", "An adana sayarwar a wannan wayar. Za a aika ta idan intanet ya dawo.", "Vente enregistrée sur cet appareil. Elle sera synchronisée au retour d'internet.");

  // ---------- Sales / POS ----------
  T("POINT OF SALE", "WURIN SAYARWA", "POINT DE VENTE");
  T("Record sales, receive payments and manage transactions.", "Rubuta sayarwa, karɓi kuɗi kuma sarrafa hada-hada.", "Enregistrez les ventes, encaissez les paiements et gérez les transactions.");
  T("🛒 Select Product", "🛒 Zaɓi Kaya", "🛒 Choisir un produit");
  T("Choose Product", "Zaɓi Kaya", "Choisir un produit");
  T("Loading products...", "Ana ɗauko kaya...", "Chargement des produits...");
  T("Quantity", "Adadi", "Quantité");
  T("+ Add to Cart", "+ Saka a Kwando", "+ Ajouter au panier");
  T("🧺 Shopping Cart", "🧺 Kwandon Sayayya", "🧺 Panier");
  T("Your cart is empty.", "Kwandonku babu komai.", "Votre panier est vide.");
  T("Total Amount", "Jimillar Kuɗi", "Montant total");
  T("💳 Payment", "💳 Biya", "💳 Paiement");
  T("Payment Method", "Hanyar Biya", "Mode de paiement");
  T("Bank Transfer", "Aikawa ta Banki", "Virement bancaire");
  T("POS Terminal", "Na'urar POS", "Terminal POS");
  T("Credit (Bashi)", "Bashi", "Crédit (dette)");
  T("Customer (Bashi)", "Abokin Ciniki (Bashi)", "Client (crédit)");
  T("Select customer", "Zaɓi abokin ciniki", "Choisir un client");
  T("Customer must be saved in", "Dole abokin ciniki ya kasance a cikin", "Le client doit être enregistré dans");
  T(". The unpaid amount is added to Debts automatically.", ". Ana ƙara ragowar kuɗin cikin Bashi kai tsaye.", ". Le montant impayé est ajouté automatiquement aux dettes.");
  T("Amount Received / Deposit (₦)", "Kuɗin da aka Karɓa / Ajiya (₦)", "Montant reçu / acompte (₦)");
  T("Enter amount received", "Shigar da kuɗin da aka karɓa", "Entrez le montant reçu");
  T("Change", "Canji", "Monnaie à rendre");
  T("Owed (Bashi)", "Ragowar Bashi", "Reste dû (crédit)");
  T("Complete Sale", "Kammala Sayarwa", "Terminer la vente");
  T("No customers yet - add one first", "Babu abokin ciniki tukuna - ƙara ɗaya tukuna", "Aucun client - ajoutez-en un d'abord");
  T("Deposit paid now (0 if none)", "Ajiyar da aka biya yanzu (0 idan babu)", "Acompte versé maintenant (0 si aucun)");
  T("Select a product", "Zaɓi kaya", "Choisir un produit");
  T("{0} (Stock: {1})", "{0} (Kaya: {1})", "{0} (Stock : {1})");
  T("{0} (Stock: {1}) ⚠️ Low", "{0} (Kaya: {1}) ⚠️ Kaɗan", "{0} (Stock : {1}) ⚠️ Faible");
  T("Products loaded successfully.", "An ɗauko kaya.", "Produits chargés.");
  T("No products found. Add products to Inventory first.", "Ba a sami kaya ba. Ƙara kaya a Kaya tukuna.", "Aucun produit trouvé. Ajoutez d'abord des produits au stock.");
  T("Please select a product.", "Don Allah zaɓi kaya.", "Veuillez choisir un produit.");
  T("Enter a valid quantity.", "Shigar da adadi mai inganci.", "Entrez une quantité valide.");
  T("Product not found.", "Ba a sami kayan ba.", "Produit introuvable.");
  T("Only {0} units available.", "{0} kawai ne ke akwai.", "Seulement {0} unités disponibles.");
  T("Cart quantity exceeds available stock.", "Adadin da ke kwando ya wuce kayan da ke akwai.", "La quantité du panier dépasse le stock disponible.");
  T("Product added to cart!", "An saka kaya a kwando!", "Produit ajouté au panier !");
  T("Remove", "Cire", "Retirer");
  T("Please select a customer for a credit sale.", "Don Allah zaɓi abokin ciniki don sayarwar bashi.", "Veuillez choisir un client pour une vente à crédit.");
  T("Enter a valid deposit amount.", "Shigar da adadin ajiya mai inganci.", "Entrez un montant d'acompte valide.");
  T("Deposit must be less than the total. For full payment use Cash, Transfer or POS.", "Ajiya dole ta gaza jimillar kuɗi. Don cikakken biya, yi amfani da Kuɗi Hannu, Aikawa ko POS.", "L'acompte doit être inférieur au total. Pour un paiement complet, utilisez Espèces, Virement ou POS.");
  T("Amount received is not enough.", "Kuɗin da aka karɓa bai isa ba.", "Le montant reçu est insuffisant.");
  T("Processing sale...", "Ana aiwatar da sayarwa...", "Traitement de la vente...");
  T("{0} no longer exists.", "{0} ba ya nan kuma.", "{0} n'existe plus.");
  T("Insufficient stock for {0}. Available: {1}", "Kaya ba su isa ba don {0}. Akwai: {1}", "Stock insuffisant pour {0}. Disponible : {1}");
  T("The price of {0} has changed. Please refresh and add it again.", "Farashin {0} ya canza. Don Allah sake lodawa kuma ku sake saka shi.", "Le prix de {0} a changé. Veuillez actualiser et l'ajouter à nouveau.");
  T("Deposit must be less than the total amount.", "Ajiya dole ta gaza jimillar kuɗi.", "L'acompte doit être inférieur au montant total.");
  T("Credit sale saved! Debt recorded for {0}.", "An adana sayarwar bashi! An rubuta bashi ga {0}.", "Vente à crédit enregistrée ! Dette enregistrée pour {0}.");
  T("Sale completed successfully! Inventory updated.", "An kammala sayarwa! An sabunta kaya.", "Vente terminée ! Stock mis à jour.");
  T("Ready for next sale.", "A shirye don sayarwa ta gaba.", "Prêt pour la vente suivante.");
  T("Sale failed: {0}", "Sayarwar bai yi nasara ba: {0}", "Échec de la vente : {0}");
}

// =====================================================
// TRANSLATION ENGINE
// =====================================================
templates.sort((a, b) => b.literalLength - a.literalLength);

function translateCore(core, depth = 0) {
  if (exact.has(core)) return exact.get(core);

  if (depth > 2) return core;

  for (const item of templates) {
    const match = item.regex.exec(core);

    if (match) {
      return item.value.replace(/\{(\d)\}/g, (all, index) => {
        const captured = match[Number(index) + 1];
        return captured === undefined
          ? all
          : translateCore(captured, depth + 1);
      });
    }
  }

  return core;
}

export function translate(text) {
  if (language === "en" || typeof text !== "string") return text;

  const core = text.trim();
  if (!core) return text;

  const result = translateCore(core);
  if (result === core) return text;

  const lead = text.match(/^\s*/)[0];
  const trail = text.match(/\s*$/)[0];
  return lead + result + trail;
}

function translateMessage(message) {
  return String(message)
    .split("\n")
    .map((line) => translate(line))
    .join("\n");
}

const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE"]);
const ATTRIBUTES = ["placeholder", "title", "aria-label"];

function translateTextNode(node) {
  const parent = node.parentElement;

  if (!parent || SKIP_TAGS.has(parent.tagName)) return;

  const translated = translate(node.nodeValue);

  if (translated !== node.nodeValue) {
    node.nodeValue = translated;
  }
}

function translateAttributes(element) {
  ATTRIBUTES.forEach((name) => {
    if (element.hasAttribute && element.hasAttribute(name)) {
      const value = element.getAttribute(name);
      const translated = translate(value);

      if (translated !== value) {
        element.setAttribute(name, translated);
      }
    }
  });
}

function translateTree(root) {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root);
    return;
  }

  if (root.nodeType !== Node.ELEMENT_NODE) return;

  if (SKIP_TAGS.has(root.tagName)) return;

  translateAttributes(root);

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
  );

  while (walker.nextNode()) {
    const node = walker.currentNode;

    if (node.nodeType === Node.TEXT_NODE) {
      translateTextNode(node);
    } else if (!SKIP_TAGS.has(node.tagName)) {
      translateAttributes(node);
    }
  }
}

function translateHeadings() {
  document.querySelectorAll("h1").forEach((heading) => {
    const parts = [];
    const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);

    while (walker.nextNode()) {
      parts.push(walker.currentNode.nodeValue);
    }

    const key = parts.join(" ").split(/\s+/).filter(Boolean).join(" ");

    if (H1.has(key)) {
      heading.innerHTML = H1.get(key);
    }
  });
}

function addLanguagePicker() {
  const select = document.createElement("select");
  select.id = "langSelect";
  select.setAttribute("aria-label", "Language");

  LANGUAGES.forEach((item) => {
    const option = document.createElement("option");
    option.value = item.code;
    option.textContent = item.name;
    select.appendChild(option);
  });

  select.value = language;

  select.addEventListener("change", () => {
    setLanguage(select.value);
  });

  const style =
    "background:#0d2419;color:#e8f5ee;border:1px solid #ffffff30;" +
    "border-radius:8px;padding:6px 8px;font-size:13px;";

  const topbar = document.querySelector(".topbar");

  if (topbar) {
    select.style.cssText = style + "margin-left:auto;margin-right:10px;width:auto;";
    topbar.insertBefore(select, topbar.lastElementChild);
  } else {
    select.style.cssText =
      style + "position:fixed;bottom:12px;right:12px;z-index:50;width:auto;";
    document.body.appendChild(select);
  }
}

function startTranslator() {
  document.documentElement.lang = language;

  // The app translates itself, so stop the browser asking to translate the page
  document.documentElement.setAttribute("translate", "no");

  if (!document.getElementById("langSelect")) {
    addLanguagePicker();
  }

  if (language === "en") return;

  translateHeadings();
  translateTree(document.body);
  document.title = translate(document.title);

  // Translate text that the page adds later (messages, lists, cards)
  const observer = new MutationObserver((records) => {
    records.forEach((record) => {
      if (record.type === "characterData") {
        translateTextNode(record.target);
      } else if (record.type === "attributes") {
        translateAttributes(record.target);
      } else {
        record.addedNodes.forEach((node) => translateTree(node));
      }
    });

    // ignore the changes we just made ourselves
    observer.takeRecords();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ATTRIBUTES
  });

  // Pop-up boxes (alert, confirm, prompt)
  const nativeAlert = window.alert.bind(window);
  const nativeConfirm = window.confirm.bind(window);
  const nativePrompt = window.prompt.bind(window);

  window.alert = (message) => nativeAlert(translateMessage(message));
  window.confirm = (message) => nativeConfirm(translateMessage(message));
  window.prompt = (message, value) =>
    nativePrompt(translateMessage(message), value);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startTranslator);
} else {
  startTranslator();
}
