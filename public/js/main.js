// Global variables
let socket = null;
let currentUser = null;
let isListening = false;
let recognition = null;

// Enhanced multilingual voice commands with 13 Indian languages - GLOBAL
const voiceCommands = {
    // English
    'en-US': {
        name: 'English',
        flag: '',
        commands: {
            'go home': () => window.location.href = '/',
            'open dashboard': () => window.location.href = '/tourist',
            'find guides': () => window.location.href = '/guide',
            'admin panel': () => window.location.href = '/admin',
            'night mode': () => toggleTheme('night'),
            'day mode': () => toggleTheme('day'),
            'emergency': () => sendSOS(),
            'help': () => showVoiceHelp(),
            'logout': () => logout(),
            'safe check': () => safetyCheckIn(),
            'call guide': () => callGuide(),
            'share location': () => shareLocation()
        }
    },
    
    // Hindi - हिंदी
    'hi-IN': {
        name: 'हिंदी',
        flag: '',
        commands: {
            'घर जाओ': () => window.location.href = '/',
            'डैशबोर्ड खोलो': () => window.location.href = '/tourist',
            'गाइड खोजो': () => window.location.href = '/guide',
            'एडमिन पैनल': () => window.location.href = '/admin',
            'रात मोड': () => toggleTheme('night'),
            'दिन मोड': () => toggleTheme('day'),
            'आपातकाल': () => sendSOS(),
            'मदद': () => showVoiceHelp(),
            'लॉगआउट': () => logout(),
            'सुरक्षा जांच': () => safetyCheckIn(),
            'गाइड को कॉल करें': () => callGuide(),
            'स्थान साझा करें': () => shareLocation()
        }
    },
    
    // Urdu - اردو
    'ur-PK': {
        name: 'اردو',
        flag: '',
        commands: {
            'گھر جاؤ': () => window.location.href = '/',
            'ڈیش بورڈ کھولو': () => window.location.href = '/tourist',
            'گائیڈ تلاش کرو': () => window.location.href = '/guide',
            'ایڈمن پینل': () => window.location.href = '/admin',
            'رات موڈ': () => toggleTheme('night'),
            'دن موڈ': () => toggleTheme('day'),
            'ہنگامی حالت': () => sendSOS(),
            'مدد': () => showVoiceHelp(),
            'لاگ آؤٹ': () => logout(),
            'حفاظتی جانچ': () => safetyCheckIn(),
            'گائیڈ کو کال کریں': () => callGuide(),
            'مقام شیئر کریں': () => shareLocation()
        }
    },
    
    // Bengali - বাংলা
    'bn-BD': {
        name: 'বাংলা',
        flag: '',
        commands: {
            'বাড়ি যাও': () => window.location.href = '/',
            'ড্যাশবোর্ড খোলো': () => window.location.href = '/tourist',
            'গাইড খুঁজো': () => window.location.href = '/guide',
            'অ্যাডমিন প্যানেল': () => window.location.href = '/admin',
            'রাত মোড': () => toggleTheme('night'),
            'দিন মোড': () => toggleTheme('day'),
            'জরুরি অবস্থা': () => sendSOS(),
            'সাহায্য': () => showVoiceHelp(),
            'লগআউট': () => logout(),
            'নিরাপত্তা পরীক্ষা': () => safetyCheckIn(),
            'গাইডকে কল করুন': () => callGuide(),
            'অবস্থান শেয়ার করুন': () => shareLocation()
        }
    },
    
    // Marathi - मराठी
    'mr-IN': {
        name: 'मराठी',
        flag: '',
        commands: {
            'घरी जा': () => window.location.href = '/',
            'डॅशबोर्ड उघड': () => window.location.href = '/tourist',
            'गाईड शोध': () => window.location.href = '/guide',
            'अॅडमिन पॅनेल': () => window.location.href = '/admin',
            'रात्री मोड': () => toggleTheme('night'),
            'दिवस मोड': () => toggleTheme('day'),
            'आणीबाणी': () => sendSOS(),
            'मदत': () => showVoiceHelp(),
            'लॉगआउट': () => logout(),
            'सुरक्षा तपासणी': () => safetyCheckIn(),
            'गाईडला कॉल करा': () => callGuide(),
            'स्थान शेअर करा': () => shareLocation()
        }
    },
    
    // Tamil - தமிழ்
    'ta-IN': {
        name: 'தமிழ்',
        flag: '',
        commands: {
            'வீட்டிற்கு செல்': () => window.location.href = '/',
            'டாஷ்போர்டு திற': () => window.location.href = '/tourist',
            'வழிகாட்டி தேடு': () => window.location.href = '/guide',
            'நிர்வாக பலகம்': () => window.location.href = '/admin',
            'இரவு பயன்முறை': () => toggleTheme('night'),
            'பகல் பயன்முறை': () => toggleTheme('day'),
            'அவசரநிலை': () => sendSOS(),
            'உதவி': () => showVoiceHelp(),
            'வெளியேறு': () => logout(),
            'பாதுகாப்பு சோதனை': () => safetyCheckIn(),
            'வழிகாட்டியை அழை': () => callGuide(),
            'இடம் பகிர்': () => shareLocation()
        }
    },
    
    // Telugu - తెలుగు
    'te-IN': {
        name: 'తెలుగు',
        flag: '',
        commands: {
            'ఇంటికి వెళ్లు': () => window.location.href = '/',
            'డాష్‌బోర్డ్ తెరువు': () => window.location.href = '/tourist',
            'గైడ్ వెతకండి': () => window.location.href = '/guide',
            'అడ్మిన్ ప్యానెల్': () => window.location.href = '/admin',
            'రాత్రి మోడ్': () => toggleTheme('night'),
            'పగలు మోడ్': () => toggleTheme('day'),
            'అత్యవసర పరిస్థితి': () => sendSOS(),
            'సహాయం': () => showVoiceHelp(),
            'లాగ్ అవుట్': () => logout(),
            'భద్రతా తనిఖీ': () => safetyCheckIn(),
            'గైడ్‌కు కాల్ చేయండి': () => callGuide(),
            'స్థానం పంచుకోండి': () => shareLocation()
        }
    },
    
    // Gujarati - ગુજરાતી
    'gu-IN': {
        name: 'ગુજરાતી',
        flag: '',
        commands: {
            'ઘરે જાવ': () => window.location.href = '/',
            'ડેશબોર્ડ ખોલો': () => window.location.href = '/tourist',
            'ગાઇડ શોધો': () => window.location.href = '/guide',
            'એડમિન પેનલ': () => window.location.href = '/admin',
            'રાત્રિ મોડ': () => toggleTheme('night'),
            'દિવસ મોડ': () => toggleTheme('day'),
            'કટોકટી': () => sendSOS(),
            'મદદ': () => showVoiceHelp(),
            'લૉગઆઉટ': () => logout(),
            'સુરક્ષા તપાસ': () => safetyCheckIn(),
            'ગાઇડને કૉલ કરો': () => callGuide(),
            'સ્થાન શેર કરો': () => shareLocation()
        }
    },
    
    // Kannada - ಕನ್ನಡ
    'kn-IN': {
        name: 'ಕನ್ನಡ',
        flag: '',
        commands: {
            'ಮನೆಗೆ ಹೋಗು': () => window.location.href = '/',
            'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆ': () => window.location.href = '/tourist',
            'ಗೈಡ್ ಹುಡುಕು': () => window.location.href = '/guide',
            'ಅಡ್ಮಿನ್ ಪ್ಯಾನೆಲ್': () => window.location.href = '/admin',
            'ರಾತ್ರಿ ಮೋಡ್': () => toggleTheme('night'),
            'ಹಗಲು ಮೋಡ್': () => toggleTheme('day'),
            'ತುರ್ತು ಪರಿಸ್ಥಿತಿ': () => sendSOS(),
            'ಸಹಾಯ': () => showVoiceHelp(),
            'ಲಾಗ್ ಔಟ್': () => logout(),
            'ಸುರಕ್ಷತಾ ಪರಿಶೀಲನೆ': () => safetyCheckIn(),
            'ಗೈಡ್‌ಗೆ ಕರೆ ಮಾಡು': () => callGuide(),
            'ಸ್ಥಳ ಹಂಚಿಕೊಳ್ಳಿ': () => shareLocation()
        }
    },
    
    // Malayalam - മലയാളം
    'ml-IN': {
        name: 'മലയാളം',
        flag: '',
        commands: {
            'വീട്ടിലേക്ക് പോകുക': () => window.location.href = '/',
            'ഡാഷ്‌ബോർഡ് തുറക്കുക': () => window.location.href = '/tourist',
            'ഗൈഡ് കണ്ടെത്തുക': () => window.location.href = '/guide',
            'അഡ്മിൻ പാനൽ': () => window.location.href = '/admin',
            'രാത്രി മോഡ്': () => toggleTheme('night'),
            'പകൽ മോഡ്': () => toggleTheme('day'),
            'അടിയന്തിര സാഹചര്യം': () => sendSOS(),
            'സഹായം': () => showVoiceHelp(),
            'ലോഗ് ഔട്ട്': () => logout(),
            'സുരക്ഷാ പരിശോധന': () => safetyCheckIn(),
            'ഗൈഡിനെ വിളിക്കുക': () => callGuide(),
            'സ്ഥാനം പങ്കിടുക': () => shareLocation()
        }
    },
    
    // Punjabi - ਪੰਜਾਬੀ
    'pa-IN': {
        name: 'ਪੰਜਾਬੀ',
        flag: '',
        commands: {
            'ਘਰ ਜਾਓ': () => window.location.href = '/',
            'ਡੈਸ਼ਬੋਰਡ ਖੋਲ੍ਹੋ': () => window.location.href = '/tourist',
            'ਗਾਈਡ ਲੱਭੋ': () => window.location.href = '/guide',
            'ਐਡਮਿਨ ਪੈਨਲ': () => window.location.href = '/admin',
            'ਰਾਤ ਮੋਡ': () => toggleTheme('night'),
            'ਦਿਨ ਮੋਡ': () => toggleTheme('day'),
            'ਐਮਰਜੈਂਸੀ': () => sendSOS(),
            'ਮਦਦ': () => showVoiceHelp(),
            'ਲਾਗਆਊਟ': () => logout(),
            'ਸੁਰੱਖਿਆ ਜਾਂਚ': () => safetyCheckIn(),
            'ਗਾਈਡ ਨੂੰ ਕਾਲ ਕਰੋ': () => callGuide(),
            'ਸਥਾਨ ਸਾਂਝਾ ਕਰੋ': () => shareLocation()
        }
    },
    
    // Assamese - অসমীয়া
    'as-IN': {
        name: 'অসমীয়া',
        flag: '',
        commands: {
            'ঘৰলৈ যোৱা': () => window.location.href = '/',
            'ডেছবৰ্ড খোলা': () => window.location.href = '/tourist',
            'গাইড বিচাৰা': () => window.location.href = '/guide',
            'এডমিন পেনেল': () => window.location.href = '/admin',
            'ৰাতি মোড': () => toggleTheme('night'),
            'দিন মোড': () => toggleTheme('day'),
            'জৰুৰীকালীন': () => sendSOS(),
            'সহায়': () => showVoiceHelp(),
            'লগআউট': () => logout(),
            'সুৰক্ষা পৰীক্ষা': () => safetyCheckIn(),
            'গাইডক কল কৰা': () => callGuide(),
            'স্থান ভাগ কৰা': () => shareLocation()
        }
    },
    
    // Nagamese (Naga Pidgin)
    'nag-IN': {
        name: 'Nagamese',
        flag: '',
        commands: {
            'ghar jabi': () => window.location.href = '/',
            'dashboard khuli': () => window.location.href = '/tourist',
            'guide bisari': () => window.location.href = '/guide',
            'admin panel': () => window.location.href = '/admin',
            'rati mode': () => toggleTheme('night'),
            'din mode': () => toggleTheme('day'),
            'emergency': () => sendSOS(),
            'help': () => showVoiceHelp(),
            'logout': () => logout(),
            'safety check': () => safetyCheckIn(),
            'guide ke call kori': () => callGuide(),
            'jagah share kori': () => shareLocation()
        }
    }
};

// Initialize Socket.IO connection
function initSocket() {
    if (!socket) {
        socket = io();
        
        socket.on('connect', () => {
            console.log('Connected to server');
        });
        
        socket.on('disconnect', () => {
            console.log('Disconnected from server');
        });
    }
    
    return socket;
}

// Enhanced theme toggle functionality with seamless transitions
function initThemeToggle() {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            // Add transition class for smooth switching
            document.body.style.transition = 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
            
            document.body.classList.toggle('night-mode');
            const isNightMode = document.body.classList.contains('night-mode');
            const icon = themeToggle.querySelector('i');
            
            if (isNightMode) {
                icon.className = 'fas fa-sun';
                localStorage.setItem('theme', 'night');
                showNotification('🌙 Night mode activated', 'info');
                
                // Add night mode specific animations
                document.body.style.background = 'var(--bg-hero)';
                
                // Animate theme toggle button
                themeToggle.style.background = 'var(--gradient-safe-primary)';
                themeToggle.style.boxShadow = '0 0 25px rgba(0, 245, 255, 0.6)';
            } else {
                icon.className = 'fas fa-moon';
                localStorage.setItem('theme', 'day');
                showNotification('☀️ Day mode activated', 'info');
                
                // Reset to day mode styles
                themeToggle.style.background = 'var(--gradient-safe-primary)';
                themeToggle.style.boxShadow = '0 4px 15px rgba(6, 182, 212, 0.3)';
            }
            
            // Remove transition after animation completes
            setTimeout(() => {
                document.body.style.transition = '';
            }, 500);
        });
        
        // Load saved theme with smooth initialization
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'night') {
            document.body.classList.add('night-mode');
            themeToggle.querySelector('i').className = 'fas fa-sun';
            themeToggle.style.background = 'var(--gradient-safe-primary)';
        } else if (savedTheme === 'light') {
            // Legacy support for old theme system
            document.body.classList.add('theme-light');
            themeToggle.querySelector('i').className = 'fas fa-sun';
        }
    }
}

// Enhanced language toggle functionality
function initLanguageToggle() {
    const langToggle = document.getElementById('langToggle');
    if (langToggle) {
        let currentLang = localStorage.getItem('language') || 'en';
        
        // Set initial state
        updateLanguageButton(langToggle, currentLang);
        
        langToggle.addEventListener('click', () => {
            // Add click animation
            langToggle.style.transform = 'scale(0.95)';
            setTimeout(() => {
                langToggle.style.transform = '';
            }, 150);
            
            if (currentLang === 'en') {
                currentLang = 'hi';
                updateLanguageButton(langToggle, 'hi');
                showNotification('🇮🇳 भाषा हिंदी में बदल दी गई', 'info');
                // Here you would implement actual language switching logic
                translatePage('hi');
            } else {
                currentLang = 'en';
                updateLanguageButton(langToggle, 'en');
                showNotification('🇺🇸 Language switched to English', 'info');
                translatePage('en');
            }
            
            localStorage.setItem('language', currentLang);
        });
    }
}

// Update language button appearance
function updateLanguageButton(button, lang) {
    if (lang === 'hi') {
        button.innerHTML = '<i class="fas fa-language me-1"></i>हिं/EN';
        button.style.background = 'rgba(245, 158, 11, 0.1)';
        button.style.borderColor = 'rgba(245, 158, 11, 0.5)';
    } else {
        button.innerHTML = '<i class="fas fa-language me-1"></i>EN/हिं';
        button.style.background = 'var(--glass-bg)';
        button.style.borderColor = 'var(--glass-border)';
    }
}

// Enhanced Audio Input functionality
function initAudioInput() {
    // Create audio input button if it doesn't exist
    let audioButton = document.getElementById('audioButton');
    if (!audioButton) {
        audioButton = createAudioButton();
    }
    
    // Initialize Speech Recognition
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        recognition = new SpeechRecognition();
        
        recognition.continuous = false;
        recognition.interimResults = false;
        recognition.lang = localStorage.getItem('language') === 'hi' ? 'hi-IN' : 'en-US';
        
        recognition.onstart = function() {
            isListening = true;
            audioButton.classList.add('listening');
            audioButton.innerHTML = '<i class="fas fa-microphone-slash"></i>';
            showNotification('🎤 Listening...', 'info', 1000);
        };
        
        recognition.onresult = function(event) {
            const transcript = event.results[0][0].transcript;
            processVoiceCommand(transcript);
        };
        
        recognition.onerror = function(event) {
            console.error('Speech recognition error:', event.error);
            showNotification('Voice recognition error. Please try again.', 'warning');
            resetAudioButton();
        };
        
        recognition.onend = function() {
            resetAudioButton();
        };
        
        audioButton.addEventListener('click', toggleVoiceRecognition);
    } else {
        audioButton.style.display = 'none';
        console.warn('Speech recognition not supported in this browser');
    }
}

// Create audio input button
function createAudioButton() {
    const navbar = document.querySelector('.navbar-nav:last-child');
    const audioItem = document.createElement('li');
    audioItem.className = 'nav-item';
    
    const audioButton = document.createElement('button');
    audioButton.id = 'audioButton';
    audioButton.className = 'btn btn-sm me-2';
    audioButton.innerHTML = '<i class="fas fa-microphone"></i>';
    audioButton.title = 'Voice Commands';
    audioButton.style.cssText = `
        background: var(--glass-bg);
        backdrop-filter: var(--glass-backdrop);
        border: 2px solid var(--glass-border);
        color: var(--text-contrast);
        width: 45px;
        height: 45px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
        position: relative;
        overflow: hidden;
    `;
    
    // Add hover effects
    audioButton.addEventListener('mouseenter', () => {
        audioButton.style.background = 'rgba(16, 185, 129, 0.1)';
        audioButton.style.borderColor = 'rgba(16, 185, 129, 0.5)';
        audioButton.style.transform = 'translateY(-2px) scale(1.05)';
        audioButton.style.boxShadow = '0 8px 20px rgba(16, 185, 129, 0.3)';
    });
    
    audioButton.addEventListener('mouseleave', () => {
        if (!isListening) {
            audioButton.style.background = 'var(--glass-bg)';
            audioButton.style.borderColor = 'var(--glass-border)';
            audioButton.style.transform = '';
            audioButton.style.boxShadow = '';
        }
    });
    
    audioItem.appendChild(audioButton);
    
    // Insert before theme toggle
    const themeToggleItem = document.querySelector('#themeToggle').parentElement;
    navbar.insertBefore(audioItem, themeToggleItem);
    
    return audioButton;
}

// Toggle voice recognition
function toggleVoiceRecognition() {
    if (isListening) {
        recognition.stop();
        resetAudioButton();
    } else {
        recognition.start();
    }
}

// Reset audio button to default state
function resetAudioButton() {
    isListening = false;
    const audioButton = document.getElementById('audioButton');
    if (audioButton) {
        audioButton.classList.remove('listening');
        audioButton.innerHTML = '<i class="fas fa-microphone"></i>';
        audioButton.style.background = 'var(--glass-bg)';
        audioButton.style.borderColor = 'var(--glass-border)';
        audioButton.style.transform = '';
        audioButton.style.boxShadow = '';
    }
}

// Process voice commands - FIXED
function processVoiceCommand(command) {
    const lowerCommand = command.toLowerCase().trim();
    showNotification(`🎤 Command: "${command}"`, 'info');
    
    let commandExecuted = false;
    // Get the correct selected language
    const currentLang = localStorage.getItem('selectedLanguage') || 'en-US';
    
    // Check if the language exists in our voice commands
    if (voiceCommands[currentLang]) {
        for (const [key, action] of Object.entries(voiceCommands[currentLang].commands)) {
            if (lowerCommand.includes(key.toLowerCase())) {
                action();
                commandExecuted = true;
                break;
            }
        }
    }
    
    if (!commandExecuted) {
        const langData = voiceCommands[currentLang];
        const helpMessages = {
            'en-US': 'Command not recognized. Say "help" for available commands.',
            'hi-IN': 'कमांड पहचाना नहीं गया। उपलब्ध कमांड के लिए "मदद" कहें।',
            'ur-PK': 'کمانڈ کی شناخت نہیں ہوئی۔ دستیاب کمانڈز کے لیے "مدد" کہیں۔',
            'bn-BD': 'কমান্ড চিনতে পারিনি। উপলব্ধ কমান্ডের জন্য "সাহায্য" বলুন।',
            'mr-IN': 'आदेश ओळखला नाही. उपलब्ध आदेशांसाठी "मदत" म्हणा.',
            'ta-IN': 'கட்டளை அடையாளம் காணப்படவில்லை. கிடைக்கும் கட்டளைகளுக்கு "உதவி" என்று சொல்லுங்கள்.',
            'te-IN': 'కమాండ్ గుర్తించబడలేదు. అందుబాటులో ఉన్న కమాండ్‌ల కోసం "సహాయం" అని చెప్పండి.',
            'gu-IN': 'આદેશ ઓળખાયો નથી. ઉપલબ્ધ આદેશો માટે "મદદ" કહો.',
            'kn-IN': 'ಆಜ್ಞೆ ಗುರುತಿಸಲಾಗಿಲ್ಲ. ಲಭ್ಯವಿರುವ ಆಜ್ಞೆಗಳಿಗಾಗಿ "ಸಹಾಯ" ಎಂದು ಹೇಳಿ.',
            'ml-IN': 'കമാൻഡ് തിരിച്ചറിഞ്ഞില്ല. ലഭ്യമായ കമാൻഡുകൾക്കായി "സഹായം" എന്ന് പറയുക.',
            'pa-IN': 'ਕਮਾਂਡ ਪਛਾਣਿਆ ਨਹੀਂ ਗਿਆ। ਉਪਲਬਧ ਕਮਾਂਡਾਂ ਲਈ "ਮਦਦ" ਕਹੋ।',
            'as-IN': 'আদেশ চিনিব পৰা নগ\'ল। উপলব্ধ আদেশৰ বাবে "সহায়" কওক।',
            'nag-IN': 'Command recognize nai kori. Available commands laga "help" kobi.'
        };
        
        showNotification(helpMessages[currentLang] || helpMessages['en-US'], 'warning');
    }
}

// Simple translation function (placeholder for full implementation)
function translatePage(lang) {
    // This is a simplified example - in a real app you'd use a proper i18n library
    const translations = {
        'en': {
            'Travel Smarter. Stay Safer.': 'Travel Smarter. Stay Safer.',
            'Experience Secure Tourism.': 'Experience Secure Tourism.'
        },
        'hi': {
            'Travel Smarter. Stay Safer.': 'स्मार्ट यात्रा करें। सुरक्षित रहें।',
            'Experience Secure Tourism.': 'सुरक्षित पर्यटन का अनुभव लें।'
        }
    };
    
    // Update language for speech recognition
    if (recognition) {
        recognition.lang = lang === 'hi' ? 'hi-IN' : 'en-US';
    }
    
    console.log(`Language switched to: ${lang}`);
}

// Theme toggle functionality
function toggleNightMode() {
    document.body.classList.toggle('night-mode');
    const isNightMode = document.body.classList.contains('night-mode');
    localStorage.setItem('nightMode', isNightMode);
    localStorage.setItem('theme', isNightMode ? 'night' : 'day');
    showNotification(isNightMode ? '🌙 Night mode enabled' : '☀️ Day mode enabled', 'info');
}

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Initialize Socket.IO
    initSocket();
    
    // Initialize enhanced theme toggle
    initThemeToggle();
    
    // Initialize enhanced language toggle
    initLanguageToggle();
    
    // Initialize audio input
    initAudioInput();
    
    // Initialize auth UI
    initAuthUI();
    
    // Initialize enhanced features
    initEnhancedFeatures();
    
    // Initialize tooltips
    const tooltipTriggerList = [].slice.call(document.querySelectorAll('[title]'));
    tooltipTriggerList.map(function (tooltipTriggerEl) {
        return new bootstrap.Tooltip(tooltipTriggerEl);
    });
    
    // Update current time every second
    setInterval(() => {
        const timeElements = document.querySelectorAll('#lastUpdate');
        timeElements.forEach(el => {
            el.textContent = new Date().toLocaleTimeString();
        });
    }, 1000);
    
    // Check if user is logged in
    const token = localStorage.getItem('authToken');
    if (token) {
        // Verify token and get user info
        apiCall('/api/auth/me')
            .then(response => {
                currentUser = response.user;
                console.log('User authenticated:', currentUser);
                if (currentUser?.email) {
                    localStorage.setItem('userEmail', currentUser.email);
                    initAuthUI();
                }
            })
            .catch(error => {
                console.log('User not authenticated');
                localStorage.removeItem('authToken');
                initAuthUI();
            });
    }

    // Create cursor glow element
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);

    // Smoothly move glow with pointer
    let glowX = 0, glowY = 0;
    let targetX = 0, targetY = 0;
    const lerp = (a, b, n) => (1 - n) * a + n * b;
    function animateGlow() {
        glowX = lerp(glowX, targetX, 0.12);
        glowY = lerp(glowY, targetY, 0.12);
        glow.style.transform = `translate(${glowX - 80}px, ${glowY - 80}px)`;
        requestAnimationFrame(animateGlow);
    }
    window.addEventListener('pointermove', (e) => { targetX = e.clientX; targetY = e.clientY; });
    animateGlow();

    // Scroll progress bar
    const progress = document.querySelector('.scroll-progress');
    const updateProgress = () => {
        const scrollTop = document.documentElement.scrollTop || document.body.scrollTop;
        const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const width = Math.min(100, (scrollTop / scrollHeight) * 100);
        if (progress) progress.style.width = width + '%';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();

    // Reveal on scroll using IntersectionObserver
    const revealer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed');
                revealer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    document.querySelectorAll('[data-reveal]').forEach(el => {
        el.classList.add('reveal');
        revealer.observe(el);
    });

    // Parallax effect for hero floating icons and background
    const parallaxEls = document.querySelectorAll('.floating-icon, .hero-bg');
    window.addEventListener('scroll', () => {
        const y = window.scrollY;
        parallaxEls.forEach((el) => {
            const speed = el.classList.contains('hero-bg') ? 0.2 : 0.4;
            el.style.transform = `translateY(${y * speed}px)`;
        });
    }, { passive: true });
});

// Enhanced UI Functions
function initEnhancedFeatures() {
    // Load theme preference with enhanced support
    const savedTheme = localStorage.getItem('theme');
    const nightMode = localStorage.getItem('nightMode') === 'true';
    
    if (savedTheme === 'night' || nightMode) {
        document.body.classList.add('night-mode');
        const themeToggle = document.getElementById('themeToggle');
        if (themeToggle) {
            themeToggle.querySelector('i').className = 'fas fa-sun';
        }
    }
    
    // Initialize Lucide icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }
    
    // Add CSS for enhanced audio button animations
    const style = document.createElement('style');
    style.textContent = `
        #audioButton.listening {
            background: var(--gradient-danger-primary) !important;
            border-color: rgba(239, 68, 68, 0.8) !important;
            animation: audio-pulse 1s ease-in-out infinite !important;
            box-shadow: 0 0 25px rgba(239, 68, 68, 0.6) !important;
        }
        
        @keyframes audio-pulse {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
        }
        
        #audioButton::before {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 0;
            height: 0;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 50%;
            transform: translate(-50%, -50%);
            transition: width 0.3s, height 0.3s;
        }
        
        #audioButton:hover::before {
            width: 100px;
            height: 100px;
        }
        
        .night-mode #audioButton {
            background: rgba(11, 20, 38, 0.9) !important;
            border-color: rgba(0, 245, 255, 0.3) !important;
            color: var(--night-neon) !important;
        }
        
        .night-mode #audioButton:hover {
            background: rgba(0, 245, 255, 0.1) !important;
            border-color: rgba(0, 245, 255, 0.6) !important;
            box-shadow: 0 8px 20px rgba(0, 245, 255, 0.3) !important;
        }
    `;
    document.head.appendChild(style);
    
    // Demo geofence alert
    setTimeout(() => {
        showGeofenceToast('warning', 'Safety Alert', 'You are approaching a high-risk area. Consider alternative routes.');
    }, 3000);
    
    // Animate safety score if present
    const safetyScore = document.getElementById('safetyScore');
    if (safetyScore) {
        animateSafetyScore(85);
    }
}

// Export functions for global use
window.sendSOS = sendSOS;
window.showNotification = showNotification;
window.getCurrentLocation = getCurrentLocation;
window.apiCall = apiCall;
window.timeAgo = timeAgo;
window.formatDistance = formatDistance;
window.initAuthUI = initAuthUI;
window.toggleNightMode = toggleNightMode;
window.showGeofenceToast = showGeofenceToast;
window.animateSafetyScore = animateSafetyScore;
window.createMapCluster = createMapCluster;
window.processVoiceCommand = processVoiceCommand;
window.toggleVoiceRecognition = toggleVoiceRecognition;