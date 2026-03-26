import React, { createContext, useContext, useState, useEffect } from 'react';

const LanguageContext = createContext();

const translations = {
  en: {
    // Navigation
    home: "Home",
    dashboard: "Dashboard",
    seeds: "Seeds",
    pests: "Pests",
    infections: "Infections",
    nutrients: "Nutrients",
    diagnosis: "Crop Issues",
    consultation: "Consultation",
    profile: "Profile",
    login: "Login",
    register: "Register",
    logout: "Logout",
    
    // Landing
    heroTitle: "OCF - SPIN",
    heroSubtitle: "Organic Carbon Farming",
    heroDescription: "S for Seeds, P for Pests, I for Infections, N for Nutrients",
    heroTagline: "If every farmer knows about this, no need to depend on anyone for agriculture issues",
    getStarted: "Get Started",
    learnMore: "Learn More",
    createdBy: "Program created by Rupineni Kaanthi",
    creatorTitle: "Farmer, Independent Farming Lecturer & Scientist, Bamboo Farming Expert",
    
    // Auth
    mobileNumber: "Mobile Number",
    password: "Password",
    confirmPassword: "Confirm Password",
    name: "Full Name",
    loginTitle: "Welcome Back",
    registerTitle: "Join OCF-SPIN",
    noAccount: "Don't have an account?",
    hasAccount: "Already have an account?",
    
    // Profile
    bankDetails: "Bank Details",
    accountNumber: "Account Number",
    ifscCode: "IFSC Code",
    accountHolderName: "Account Holder Name",
    landDetails: "Land Details",
    surveyNumber: "Survey Number",
    extentAcres: "Extent (Acres)",
    landType: "Land Type",
    wetLand: "Wet Land",
    dryLand: "Dry Land",
    addLand: "Add Land",
    previousCrops: "Previous Crops",
    cropCategory: "Crop Category",
    cropName: "Crop Name",
    farmingMethod: "Farming Method",
    natural: "Natural",
    organic: "Organic",
    chemical: "Chemical",
    addCrop: "Add Crop",
    saveProfile: "Save Profile",
    
    // Categories
    grains: "Grains",
    cereals: "Cereals",
    pulses: "Pulses",
    millets: "Millets",
    oilSeeds: "Oil Seeds",
    vegetables: "Vegetables",
    fruits: "Fruits",
    flowers: "Flower Crops",
    other: "Other (Sugarcane, etc.)",
    
    // Subscription
    subscriptionPlans: "Subscription Plans",
    groupClasses: "Group Classes",
    carbonCredits: "Carbon Credits Climate Program",
    perYear: "per year",
    oneTime: "one-time",
    subscribe: "Subscribe Now",
    features: "Features",
    currentPlan: "Current Plan",
    active: "Active",
    expiresOn: "Expires on",
    enrolled: "Enrolled",
    
    // Diagnosis
    uploadImage: "Upload Crop Image",
    dragDrop: "Drag and drop or click to upload",
    analyzing: "Analyzing...",
    diagnosisResult: "Diagnosis Result",
    diagnosisHistory: "Diagnosis History",
    noDiagnosis: "No diagnosis history yet",
    
    // Consultation
    requestConsultation: "Request Consultation",
    cropType: "Crop Type",
    issueDescription: "Describe your issue",
    preferredLanguage: "Preferred Language",
    submit: "Submit Request",
    consultationHistory: "Consultation History",
    pending: "Pending",
    completed: "Completed",
    
    // SPIN
    seedsTitle: "Seeds Knowledge",
    pestsTitle: "Pest Identification",
    infectionsTitle: "Disease Guide",
    nutrientsTitle: "Nutrient Deficiency Chart",
    solution: "Solution",
    symptoms: "Symptoms",
    treatment: "Treatment",
    affectedCrops: "Affected Crops",
    
    // Common
    loading: "Loading...",
    error: "Error",
    success: "Success",
    cancel: "Cancel",
    save: "Save",
    delete: "Delete",
    edit: "Edit",
    view: "View",
    subscriptionRequired: "Active subscription required",
    
    // Footer
    footerText: "Empowering farmers with knowledge",
    contactUs: "Contact Us"
  },
  te: {
    // Navigation
    home: "హోమ్",
    dashboard: "డాష్‌బోర్డ్",
    seeds: "విత్తనాలు",
    pests: "పురుగులు",
    infections: "వ్యాధులు",
    nutrients: "పోషకాలు",
    diagnosis: "పంట సమస్యలు",
    consultation: "సంప్రదింపు",
    profile: "ప్రొఫైల్",
    login: "లాగిన్",
    register: "నమోదు",
    logout: "లాగ్అవుట్",
    
    // Landing
    heroTitle: "OCF - SPIN",
    heroSubtitle: "ఆర్గానిక్ కార్బన్ ఫార్మింగ్",
    heroDescription: "S - విత్తనాలు, P - పురుగులు, I - వ్యాధులు, N - పోషకాలు",
    heroTagline: "ప్రతి రైతుకు ఇది తెలిస్తే, వ్యవసాయ సమస్యలకు ఎవరిపైనా ఆధారపడాల్సిన అవసరం లేదు",
    getStarted: "ప్రారంభించండి",
    learnMore: "మరింత తెలుసుకోండి",
    createdBy: "రూపినేని కాంతి ద్వారా సృష్టించబడిన కార్యక్రమం",
    creatorTitle: "రైతు, స్వతంత్ర వ్యవసాయ ఉపన్యాసకుడు & శాస్త్రవేత్త, వెదురు వ్యవసాయ నిపుణుడు",
    
    // Auth
    mobileNumber: "మొబైల్ నంబర్",
    password: "పాస్‌వర్డ్",
    confirmPassword: "పాస్‌వర్డ్ నిర్ధారించండి",
    name: "పూర్తి పేరు",
    loginTitle: "తిరిగి స్వాగతం",
    registerTitle: "OCF-SPINలో చేరండి",
    noAccount: "ఖాతా లేదా?",
    hasAccount: "ఇప్పటికే ఖాతా ఉందా?",
    
    // Profile
    bankDetails: "బ్యాంక్ వివరాలు",
    accountNumber: "ఖాతా నంబర్",
    ifscCode: "IFSC కోడ్",
    accountHolderName: "ఖాతాదారు పేరు",
    landDetails: "భూమి వివరాలు",
    surveyNumber: "సర్వే నంబర్",
    extentAcres: "విస్తీర్ణం (ఎకరాలు)",
    landType: "భూమి రకం",
    wetLand: "మాగాణి భూమి",
    dryLand: "మెట్ట భూమి",
    addLand: "భూమి జోడించండి",
    previousCrops: "గత పంటలు",
    cropCategory: "పంట వర్గం",
    cropName: "పంట పేరు",
    farmingMethod: "వ్యవసాయ పద్ధతి",
    natural: "సహజ",
    organic: "సేంద్రీయ",
    chemical: "రసాయన",
    addCrop: "పంట జోడించండి",
    saveProfile: "ప్రొఫైల్ సేవ్ చేయండి",
    
    // Categories
    grains: "ధాన్యాలు",
    cereals: "తృణధాన్యాలు",
    pulses: "పప్పులు",
    millets: "చిరుధాన్యాలు",
    oilSeeds: "నూనె గింజలు",
    vegetables: "కూరగాయలు",
    fruits: "పండ్లు",
    flowers: "పూల పంటలు",
    other: "ఇతరాలు (చెరకు, మొదలైనవి)",
    
    // Subscription
    subscriptionPlans: "సభ్యత్వ ప్రణాళికలు",
    groupClasses: "గ్రూప్ క్లాసులు",
    carbonCredits: "కార్బన్ క్రెడిట్స్ క్లైమేట్ ప్రోగ్రామ్",
    perYear: "ప్రతి సంవత్సరం",
    oneTime: "ఒక్కసారి",
    subscribe: "ఇప్పుడే సబ్‌స్క్రైబ్ చేయండి",
    features: "ఫీచర్లు",
    currentPlan: "ప్రస్తుత ప్లాన్",
    active: "యాక్టివ్",
    expiresOn: "గడువు తేదీ",
    enrolled: "నమోదు చేయబడింది",
    
    // Diagnosis
    uploadImage: "పంట చిత్రాన్ని అప్‌లోడ్ చేయండి",
    dragDrop: "డ్రాగ్ అండ్ డ్రాప్ చేయండి లేదా అప్‌లోడ్ చేయడానికి క్లిక్ చేయండి",
    analyzing: "విశ్లేషిస్తోంది...",
    diagnosisResult: "రోగనిర్ధారణ ఫలితం",
    diagnosisHistory: "రోగనిర్ధారణ చరిత్ర",
    noDiagnosis: "ఇంకా రోగనిర్ధారణ చరిత్ర లేదు",
    
    // Consultation
    requestConsultation: "సంప్రదింపు అభ్యర్థన",
    cropType: "పంట రకం",
    issueDescription: "మీ సమస్యను వివరించండి",
    preferredLanguage: "ప్రాధాన్య భాష",
    submit: "అభ్యర్థన సమర్పించండి",
    consultationHistory: "సంప్రదింపు చరిత్ర",
    pending: "పెండింగ్",
    completed: "పూర్తయింది",
    
    // SPIN
    seedsTitle: "విత్తనాల జ్ఞానం",
    pestsTitle: "పురుగుల గుర్తింపు",
    infectionsTitle: "వ్యాధి గైడ్",
    nutrientsTitle: "పోషక లోపం చార్ట్",
    solution: "పరిష్కారం",
    symptoms: "లక్షణాలు",
    treatment: "చికిత్స",
    affectedCrops: "ప్రభావిత పంటలు",
    
    // Common
    loading: "లోడ్ అవుతోంది...",
    error: "లోపం",
    success: "విజయం",
    cancel: "రద్దు",
    save: "సేవ్",
    delete: "తొలగించు",
    edit: "సవరించు",
    view: "చూడండి",
    subscriptionRequired: "యాక్టివ్ సభ్యత్వం అవసరం",
    
    // Footer
    footerText: "జ్ఞానంతో రైతులను శక్తివంతం చేయడం",
    contactUs: "మమ్మల్ని సంప్రదించండి"
  }
};

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem('ocf-spin-language') || 'en';
  });

  useEffect(() => {
    localStorage.setItem('ocf-spin-language', language);
  }, [language]);

  const t = (key) => {
    return translations[language][key] || key;
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'en' ? 'te' : 'en');
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}
