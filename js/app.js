// Globale Variablen
let personnel = [];
let missions = [];
let selectedPersonnel = [];
let missionTypes = [];
let functions = [
    "Einsatzleiter", "Gruppenführer", "Maschinist", "Angriffstrupp", "Wassertrupp",
    "Schlauchtrupp", "Atemschutzgeräteträger", "Sanitäter", "Funker", "Drehleiter",
    "Rüstwagen", "Löschfahrzeug", "Rettungsdienst", "Technische Hilfe", "Wasserversorgung",
    "Einsatzabschnitt", "Abschnittsleiter", "Zugführer", "Truppführer", "Melder",
    "Beobachter", "Sicherheitsposten"
];
let vehicles = [
    { id: 1, name: "KLF", callSign: "Florian Schwanheim 1/10" },
    { id: 2, name: "LF 8/6", callSign: "Florian Schwanheim 10/1" },
    { id: 3, name: "LF 16-TS", callSign: "Florian Schwanheim 20/1" },
    { id: 4, name: "LF 20", callSign: "Florian Schwanheim 20/2" },
    { id: 5, name: "LF 10", callSign: "Florian Schwanheim 10/2" },
    { id: 6, name: "DLK 23-12", callSign: "Florian Schwanheim 23/1" },
    { id: 7, name: "RW 2", callSign: "Florian Schwanheim 40/1" },
    { id: 8, name: "MTW", callSign: "Florian Schwanheim 60/1" },
    { id: 9, name: "ELW 1", callSign: "Florian Schwanheim 1" },
    { id: 10, name: "HLF 20/16", callSign: "Florian Schwanheim 10/6" }
];
let currentEditingMission = null;
let selectedVehicles = []; // Struktur: [{vehicle: "KLF", callSign: "Florian...", personnel: [{person, function}]}]
let currentEditingVehicle = null;
let currentVehiclePersonnel = [];
let appSettings = {
    locationName: '',
    settingsPassword: 'feuerwehr123', // Standard-Passwort für Einstellungen
    deletePassword: 'feuerwehr123' // Standard-Passwort für Löschen
};
let currentEditingPersonnel = [];
let currentEditingFunction = null;

// Service Worker für PWA registrieren
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('./sw.js')
            .then(function(registration) {
                console.log('Service Worker registriert:', registration.scope);
            })
            .catch(function(error) {
                console.log('Service Worker Registrierung fehlgeschlagen:', error);
            });
    });
}

// Initialisierung beim Laden der Seite
document.addEventListener('DOMContentLoaded', function() {
    loadData();
    initializeApp();
    updateDateTime();
    setInterval(updateDateTime, 1000);
});

// App initialisieren
function initializeApp() {
    // Navigation Event Listener
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const section = this.dataset.section;
            showSection(section);
        });
    });

    // Personnel Form Event Listener
    const personnelForm = document.getElementById('personnel-form');
    if (personnelForm) {
        personnelForm.addEventListener('submit', handlePersonnelSubmit);
    }
    
    // Mission Type Form Event Listener
    const missionTypeForm = document.getElementById('mission-type-form');
    if (missionTypeForm) {
        missionTypeForm.addEventListener('submit', handleMissionTypeSubmit);
    }
    
    // Function Form Event Listener
    const functionForm = document.getElementById('function-form');
    if (functionForm) {
        functionForm.addEventListener('submit', handleFunctionSubmit);
    }
    
    // Vehicle Form Event Listener
    const vehicleForm = document.getElementById('vehicle-form');
    if (vehicleForm) {
        vehicleForm.addEventListener('submit', handleVehicleSubmit);
    }
    
    // Mission Form Event Listener
    const missionForm = document.getElementById('mission-form');
    if (missionForm) {
        missionForm.addEventListener('submit', handleMissionSubmit);
    }
    
    // Edit Mission Form Event Listener
    const editMissionForm = document.getElementById('edit-mission-form');
    if (editMissionForm) {
        editMissionForm.addEventListener('submit', handleEditMissionSubmit);
    }
    
    // Delete Mission Form Event Listener
    const deleteMissionForm = document.getElementById('delete-mission-form');
    if (deleteMissionForm) {
        deleteMissionForm.addEventListener('submit', handleDeleteMissionSubmit);
    }

    // Setze Einsatzende auf aktuelle Zeit (Einsatzberichte werden nach dem Einsatz geschrieben)
    const now = new Date();
    const localEndDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const missionEndTime = document.getElementById('mission-end-time');
    if (missionEndTime) {
        missionEndTime.value = localEndDateTime;
    }
    
    // Setze Einsatzbeginn auf 1 Stunde vorher (realistische Einsatzdauer)
    const startTime = new Date(now.getTime() - 60 * 60 * 1000);
    const localStartDateTime = new Date(startTime.getTime() - startTime.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    const missionStartTime = document.getElementById('mission-start-time');
    if (missionStartTime) {
        missionStartTime.value = localStartDateTime;
    }
    
    // Konfiguriere datetime-local Felder
    configureDateTimeFields();
    
    // Migriere alte Missionen zu neuem Format
    migrateOldMissions();
    
    // Initialisiere Dauer-Berechnung
    initializeDurationCalculation();
    
    // Aktualisiere Zeiten beim Laden der Seite
    updateMissionTimesToCurrent();
    
    // Initialisiere Passwort-Schutz für Einstellungen
    initializeSettingsPasswordProtection();
    
    // Initialisiere Einstellungen
    initializeSettings();
    
    // Lade Einsatzarten, Personal, Funktionen und Fahrzeuge
    loadMissionTypes();
    renderPersonnelList();
    renderMissionTypesList();
    renderFunctionsList();
    renderVehiclesList();
    renderReportsList();
    
    // Einfache Tastatur-Unterstützung
    initializeSimpleKeyboardSupport();
}

// Konfiguriere datetime-local Felder für bessere Touchscreen-Unterstützung
function configureDateTimeFields() {
    const datetimeFields = document.querySelectorAll('input[type="datetime-local"]');
    
    // Setze max-Attribut auf aktuelle Zeit
    const now = new Date();
    const maxDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    
    datetimeFields.forEach(field => {
        // Setze max-Attribut um Zukunftsdaten zu verhindern
        field.setAttribute('max', maxDateTime);
        // Zusätzliche Event-Handler für datetime-local
        field.addEventListener('click', function() {
            this.focus();
            
            // Aktualisiere Einsatzende auf aktuelle Zeit beim Klick
            if (this.id === 'mission-end-time') {
                const now = new Date();
                const localEndDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                this.value = localEndDateTime;
                updateDurationDisplay(document.getElementById('mission-start-time').value, localEndDateTime, 'duration-text');
            }
            
            // Mehrere Methoden versuchen, um den Kalender zu öffnen
            if (this.showPicker) {
                this.showPicker();
            }
            
            // Fallback: Click simulieren
            setTimeout(() => {
                this.click();
            }, 50);
        });
        
        field.addEventListener('touchstart', function() {
            // console.log('DateTime-Feld berührt');
            this.focus();
            
            // Aktualisiere Einsatzende auf aktuelle Zeit beim Touch
            if (this.id === 'mission-end-time') {
                const now = new Date();
                const localEndDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                this.value = localEndDateTime;
                updateDurationDisplay(document.getElementById('mission-start-time').value, localEndDateTime, 'duration-text');
            }
            
            if (this.showPicker) {
                this.showPicker();
            }
            
            setTimeout(() => {
                this.click();
            }, 50);
        });
        
        // Focus-Handler
        field.addEventListener('focus', function() {
            // console.log('DateTime-Feld fokussiert');
            
            // Aktualisiere Einsatzende auf aktuelle Zeit beim Fokus
            if (this.id === 'mission-end-time') {
                const now = new Date();
                const localEndDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
                this.value = localEndDateTime;
                updateDurationDisplay(document.getElementById('mission-start-time').value, localEndDateTime, 'duration-text');
            }
            
            setTimeout(() => {
                if (this.showPicker) {
                    this.showPicker();
                }
            }, 100);
        });
    });
    
    // console.log(`Konfiguriert: ${datetimeFields.length} datetime-local Felder`);
}

// Validiere ob Datum/Zeit in der Vergangenheit liegt
function validateDateTimeInPast(dateTimeString, fieldName) {
    if (!dateTimeString) return { valid: true };
    
    const inputDate = new Date(dateTimeString);
    const now = new Date();
    
    if (inputDate > now) {
        return {
            valid: false,
            message: `${fieldName} muss in der Vergangenheit liegen. Aktuelle Zeit: ${now.toLocaleString('de-DE')}`
        };
    }
    
    return { valid: true };
}

// Live-Validierung mit visueller Rückmeldung
function validateAndShowError(field, value, fieldName) {
    const validation = validateDateTimeInPast(value, fieldName);
    
    // Entferne vorherige Fehlermeldungen
    const existingError = field.parentNode.querySelector('.validation-error');
    if (existingError) {
        existingError.remove();
    }
    
    // Entferne Error-Styling
    field.style.borderColor = '';
    field.style.backgroundColor = '';
    
    if (!validation.valid) {
        // Zeige Fehlermeldung
        const errorDiv = document.createElement('div');
        errorDiv.className = 'validation-error';
        errorDiv.style.color = '#dc2626';
        errorDiv.style.fontSize = '0.875rem';
        errorDiv.style.marginTop = '0.25rem';
        errorDiv.textContent = validation.message;
        
        field.parentNode.appendChild(errorDiv);
        
        // Styling für Fehler
        field.style.borderColor = '#dc2626';
        field.style.backgroundColor = '#fef2f2';
    }
}

// Validiere Einsatzzeiten
function validateMissionTimes(startTime, endTime) {
    const startValidation = validateDateTimeInPast(startTime, 'Einsatzbeginn');
    if (!startValidation.valid) {
        return startValidation;
    }
    
    const endValidation = validateDateTimeInPast(endTime, 'Einsatzende');
    if (!endValidation.valid) {
        return endValidation;
    }
    
    // Prüfe ob Ende nach Beginn liegt
    if (startTime && endTime) {
        const start = new Date(startTime);
        const end = new Date(endTime);
        
        if (end <= start) {
            return {
                valid: false,
                message: 'Einsatzende muss nach Einsatzbeginn liegen.'
            };
        }
    }
    
    return { valid: true };
}

// Berechne Dauer basierend auf Start- und Endzeit
function calculateDuration(startTime, endTime) {
    if (!startTime || !endTime) return 0;
    
    const start = new Date(startTime);
    const end = new Date(endTime);
    
    if (end <= start) return 0;
    
    const diffMs = end.getTime() - start.getTime();
    const diffMinutes = Math.round(diffMs / (1000 * 60));
    
    return diffMinutes;
}

// Initialisiere automatische Dauer-Berechnung
function initializeDurationCalculation() {
    // Event-Listener für Einsatzbeginn und -ende
    const startTimeField = document.getElementById('mission-start-time');
    const endTimeField = document.getElementById('mission-end-time');
    
    const editStartTimeField = document.getElementById('edit-mission-start-time');
    const editEndTimeField = document.getElementById('edit-mission-end-time');
    
    // Event-Listener für Hauptformular
    if (startTimeField && endTimeField) {
        startTimeField.addEventListener('change', function() {
            updateDurationDisplay(this.value, endTimeField.value, 'duration-text');
            
            // Live-Validierung
            validateAndShowError(this, this.value, 'Einsatzbeginn');
        });
        
        endTimeField.addEventListener('change', function() {
            updateDurationDisplay(startTimeField.value, this.value, 'duration-text');
            
            // Live-Validierung
            validateAndShowError(this, this.value, 'Einsatzende');
        });
    }
    
    // Event-Listener für Edit-Formular
    if (editStartTimeField && editEndTimeField) {
        editStartTimeField.addEventListener('change', function() {
            updateDurationDisplay(this.value, editEndTimeField.value, 'edit-duration-text');
            
            // Live-Validierung
            validateAndShowError(this, this.value, 'Einsatzbeginn');
        });
        
        editEndTimeField.addEventListener('change', function() {
            updateDurationDisplay(editStartTimeField.value, this.value, 'edit-duration-text');
            
            // Live-Validierung
            validateAndShowError(this, this.value, 'Einsatzende');
        });
    }
    
    // console.log('Dauer-Berechnung initialisiert');
}

// Initialisiere Einstellungen
function initializeSettings() {
    // console.log('Initialisiere Einstellungen...');
    // console.log('AppSettings:', appSettings);
    
    // Lade Ortsname in das Eingabefeld
    const locationInput = document.getElementById('location-name');
    if (locationInput) {
        locationInput.value = appSettings.locationName || '';
        // console.log('Ortsname geladen:', appSettings.locationName);
    } else {
        // console.log('Ortsname-Input nicht gefunden!');
    }
    
    // Lade Passwort-Felder (nur Platzhalter, nicht die echten Passwörter)
    const settingsPasswordInput = document.getElementById('settings-password-input');
    const deletePasswordInput = document.getElementById('delete-password-input');
    
    if (settingsPasswordInput) {
        settingsPasswordInput.placeholder = 'Aktuelles Passwort eingeben';
    }
    if (deletePasswordInput) {
        deletePasswordInput.placeholder = 'Aktuelles Passwort eingeben';
    }
    
    // Aktualisiere Titel
    updateAppTitle();
    // console.log('Einstellungen initialisiert');
}

// Aktualisiere App-Titel mit Ortsname
function updateAppTitle() {
    const titleElement = document.getElementById('main-title');
    const pageTitle = document.title;
    
    if (appSettings.locationName) {
        const newTitle = `🔥 Einsatzdokumentation Feuerwehr ${appSettings.locationName}`;
        if (titleElement) {
            titleElement.textContent = newTitle;
        }
        document.title = `Einsatzdokumentation Feuerwehr ${appSettings.locationName}`;
    } else {
        const newTitle = '🔥 Einsatzdokumentation Feuerwehr';
        if (titleElement) {
            titleElement.textContent = newTitle;
        }
        document.title = 'Einsatzdokumentation Feuerwehr';
    }
}

// Speichere Ortsname-Einstellungen
function saveLocationSettings() {
    const locationInput = document.getElementById('location-name');
    if (!locationInput) {
        // console.log('Ortsname-Input nicht gefunden!');
        return;
    }
    
    const locationName = locationInput.value.trim();
    // console.log('Speichere Ortsname:', locationName);
    
    // Validiere Eingabe
    if (locationName.length > 50) {
        alert('Ortsname darf maximal 50 Zeichen lang sein.');
        return;
    }
    
    // Speichere Einstellung
    appSettings.locationName = locationName;
    // console.log('AppSettings vor saveData:', appSettings);
    saveData();
    // console.log('Daten gespeichert');
    
    // Aktualisiere Titel
    updateAppTitle();
    
    // Erfolgsmeldung
    showNotification('Ortsname erfolgreich gespeichert!', 'success');
}

// Speichere Einstellungen-Passwort
function saveSettingsPassword() {
    const settingsPasswordInput = document.getElementById('settings-password-input');
    const newSettingsPassword = document.getElementById('new-settings-password');
    
    if (!settingsPasswordInput || !newSettingsPassword) {
        alert('Fehler: Passwort-Felder nicht gefunden!');
        return;
    }
    
    const currentPassword = settingsPasswordInput.value.trim();
    const newPassword = newSettingsPassword.value.trim();
    
    // Validiere aktuelles Passwort
    if (currentPassword !== appSettings.settingsPassword) {
        alert('Aktuelles Einstellungen-Passwort ist falsch!');
        settingsPasswordInput.focus();
        return;
    }
    
    // Validiere neues Passwort
    if (newPassword.length < 4) {
        alert('Neues Passwort muss mindestens 4 Zeichen lang sein!');
        newSettingsPassword.focus();
        return;
    }
    
    // Speichere neues Passwort
    appSettings.settingsPassword = newPassword;
    saveData();
    
    // Leere Felder
    settingsPasswordInput.value = '';
    newSettingsPassword.value = '';
    
    // Erfolgsmeldung
    showNotification('Einstellungen-Passwort erfolgreich geändert!', 'success');
}

// Speichere Lösch-Passwort
function saveDeletePassword() {
    const deletePasswordInput = document.getElementById('delete-password-input');
    const newDeletePassword = document.getElementById('new-delete-password');
    
    if (!deletePasswordInput || !newDeletePassword) {
        alert('Fehler: Passwort-Felder nicht gefunden!');
        return;
    }
    
    const currentPassword = deletePasswordInput.value.trim();
    const newPassword = newDeletePassword.value.trim();
    
    // Validiere aktuelles Passwort
    if (currentPassword !== appSettings.deletePassword) {
        alert('Aktuelles Lösch-Passwort ist falsch!');
        deletePasswordInput.focus();
        return;
    }
    
    // Validiere neues Passwort
    if (newPassword.length < 4) {
        alert('Neues Passwort muss mindestens 4 Zeichen lang sein!');
        newDeletePassword.focus();
        return;
    }
    
    // Speichere neues Passwort
    appSettings.deletePassword = newPassword;
    saveData();
    
    // Leere Felder
    deletePasswordInput.value = '';
    newDeletePassword.value = '';
    
    // Erfolgsmeldung
    showNotification('Lösch-Passwort erfolgreich geändert!', 'success');
}

// Initialisiere Passwort-Schutz für Einstellungen
function initializeSettingsPasswordProtection() {
    // Event-Listener für Passwort-Formular
    const passwordForm = document.getElementById('settings-password-form');
    if (passwordForm) {
        passwordForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const password = document.getElementById('settings-password').value;
            
            // Verwende Standard-Passwort, wenn keins gesetzt ist
            const correctPassword = appSettings.settingsPassword || 'feuerwehr123';
            
            if (password === correctPassword) {
                showSettingsContent();
                hideSettingsPasswordModal();
            } else {
                alert('Falsches Passwort! Bitte versuchen Sie es erneut.');
                document.getElementById('settings-password').value = '';
            }
        });
    }
}

// Zeige Einstellungs-Inhalt
function showSettingsContent() {
    const settingsContent = document.getElementById('settings-content');
    const passwordModal = document.getElementById('settings-password-modal');
    
    if (settingsContent) {
        settingsContent.style.display = 'flex';
        
        // Aktualisiere Personal-, Einsatzarten-, Funktions- und Fahrzeug-Listen beim Öffnen
        renderPersonnelList();
        renderMissionTypesList();
        renderFunctionsList();
        renderVehiclesList();
    }
    if (passwordModal) {
        passwordModal.style.display = 'none';
    }
}

// Verstecke Einstellungs-Inhalt
function hideSettingsContent() {
    const settingsContent = document.getElementById('settings-content');
    
    if (settingsContent) {
        settingsContent.style.display = 'none';
    }
}

// Zeige Passwort-Modal
function showSettingsPasswordModal() {
    const passwordModal = document.getElementById('settings-password-modal');
    
    if (passwordModal) {
        passwordModal.style.display = 'flex';
        const passwordInput = document.getElementById('settings-password');
        if (passwordInput) {
            passwordInput.focus();
        }
    }
}

// Verstecke Passwort-Modal
function hideSettingsPasswordModal() {
    const passwordModal = document.getElementById('settings-password-modal');
    if (passwordModal) {
        passwordModal.style.display = 'none';
        document.getElementById('settings-password').value = '';
    }
}

// Schließe Anwendung
function closeApplication() {
    if (confirm('Möchten Sie die Anwendung wirklich schließen?')) {
        // Für Web-Anwendungen: Fenster schließen
        if (window.close) {
            window.close();
        } else {
            // Fallback: Weiterleitung zu einer leeren Seite
            window.location.href = 'about:blank';
        }
    }
}

// Toggle kollabierbare Bereiche
function toggleCollapsible(header) {
    const content = header.nextElementSibling;
    const icon = header.querySelector('.collapsible-icon');
    
    if (content.classList.contains('expanded')) {
        // Zuklappen
        content.classList.remove('expanded');
        header.classList.remove('active');
    } else {
        // Aufklappen
        content.classList.add('expanded');
        header.classList.add('active');
    }
}

// Aktualisiere Einsatzzeiten auf aktuelle Zeit
function updateMissionTimesToCurrent() {
    const now = new Date();
    
    // Setze Einsatzende auf aktuelle Zeit
    const localEndDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('mission-end-time').value = localEndDateTime;
    
    // Setze Einsatzbeginn auf 1 Stunde vorher
    const startTime = new Date(now.getTime() - 60 * 60 * 1000);
    const localStartDateTime = new Date(startTime.getTime() - startTime.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('mission-start-time').value = localStartDateTime;
    
    // Aktualisiere Dauer-Anzeige
    updateDurationDisplay(localStartDateTime, localEndDateTime, 'duration-text');
}

// Formatiere Dauer in Stunden und Minuten
function formatDuration(minutes) {
    if (!minutes || minutes <= 0) {
        return 'Wird automatisch berechnet';
    }
    
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    
    if (hours === 0) {
        return `${mins} Min`;
    } else if (mins === 0) {
        return `${hours} Std`;
    } else {
        return `${hours} Std ${mins} Min`;
    }
}

// Aktualisiere Dauer-Anzeige
function updateDurationDisplay(startTime, endTime, displayElementId) {
    const duration = calculateDuration(startTime, endTime);
    const displayElement = document.getElementById(displayElementId);
    
    if (displayElement) {
        displayElement.textContent = formatDuration(duration);
    }
    
    return duration;
}

// Migriere alte Missionen zu neuem Format (startTime/endTime statt time)
function migrateOldMissions() {
    let needsMigration = false;
    
    missions.forEach(mission => {
        if (mission.time && !mission.startTime) {
            // Alte Mission mit 'time' Feld gefunden
            mission.startTime = mission.time;
            mission.endTime = mission.time; // Fallback, wird beim Bearbeiten korrigiert
            delete mission.time;
            needsMigration = true;
        }
    });
    
    if (needsMigration) {
        saveData();
        // console.log('Alte Missionen zu neuem Format migriert');
    }
}

// Einfache Tastatur-Unterstützung
function initializeSimpleKeyboardSupport() {
    // Alle Eingabefelder finden
    const inputs = document.querySelectorAll('input, textarea');
    
    inputs.forEach(input => {
        // Spezielle Behandlung für datetime-local Felder
        if (input.type === 'datetime-local') {
            // Click-Handler für datetime-local
            input.addEventListener('click', function() {
                // console.log('Click auf datetime-local Feld');
                this.focus();
                this.showPicker(); // Öffnet den Kalender
            });
            
            // Touch-Handler für datetime-local
            input.addEventListener('touchstart', function() {
                // console.log('Touch auf datetime-local Feld');
                this.focus();
                this.showPicker(); // Öffnet den Kalender
            });
            
            // Focus-Handler für datetime-local
            input.addEventListener('focus', function() {
                // console.log('Focus auf datetime-local Feld');
                // Verzögerung für bessere Kompatibilität
                setTimeout(() => {
                    this.showPicker();
                }, 100);
            });
        } else {
            // Normale Click-Handler für andere Felder
            input.addEventListener('click', function() {
                this.focus();
            });
            
            // Normale Touch-Handler für andere Felder
            input.addEventListener('touchstart', function() {
                this.focus();
            });
        }
    });
}

// Datum und Uhrzeit aktualisieren
function updateDateTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('de-DE', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    const dateString = now.toLocaleDateString('de-DE', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
    });
    
    document.getElementById('current-time').textContent = timeString;
    document.getElementById('current-date').textContent = dateString;
}

// Navigation zwischen Sektionen
function showSection(sectionName) {
    // Alle Sektionen verstecken
    document.querySelectorAll('.content-section').forEach(section => {
        section.classList.remove('active');
    });
    
    // Alle Nav-Buttons deaktivieren
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Gewählte Sektion anzeigen
    const section = document.getElementById(sectionName);
    if (!section) {
        return;
    }
    
    section.classList.add('active');
    
    // Nav-Button aktivieren
    const navBtn = document.querySelector(`[data-section="${sectionName}"]`);
    if (navBtn) {
        navBtn.classList.add('active');
    }
    
    // Spezifische Aktionen je nach Sektion
    switch(sectionName) {
        case 'reports':
            renderReportsList();
            break;
        case 'mission':
            loadMissionTypes();
            break;
    }
}

// Personalverwaltung
function showAddPersonnelForm() {
    document.getElementById('add-personnel-form').classList.remove('hidden');
    
    // Fokussiere das erste Eingabefeld
    setTimeout(() => {
        const firstInput = document.getElementById('personnel-firstname');
        if (firstInput) {
            // console.log('Fokussiere Personal-Formular Eingabefeld');
            firstInput.focus();
        }
    }, 300);
}

function hideAddPersonnelForm() {
    document.getElementById('add-personnel-form').classList.add('hidden');
    document.getElementById('personnel-form').reset();
}

function handlePersonnelSubmit(e) {
    e.preventDefault();
    
    const firstname = document.getElementById('personnel-firstname').value.trim();
    const lastname = document.getElementById('personnel-lastname').value.trim();
    
    if (!firstname || !lastname) {
        alert('Bitte geben Sie Vor- und Nachname ein.');
        return;
    }
    
    const newPersonnel = {
        id: Date.now(),
        firstname: firstname,
        lastname: lastname,
        createdAt: new Date().toISOString()
    };
    
    personnel.push(newPersonnel);
    saveData();
    renderPersonnelList();
    hideAddPersonnelForm();
    
    // Erfolgsmeldung
    showNotification('Personal erfolgreich hinzugefügt!', 'success');
}

function handleFunctionSubmit(e) {
    e.preventDefault();
    
    if (currentEditingFunction !== null) {
        // Bearbeitung (wird in editFunction behandelt)
        return;
    }
    
    const name = document.getElementById('function-name').value.trim();
    
    if (!name) {
        alert('Bitte geben Sie eine Funktion ein.');
        return;
    }
    
    if (functions.find(f => f.toLowerCase() === name.toLowerCase())) {
        alert('Diese Funktion existiert bereits.');
        return;
    }
    
    functions.push(name);
    saveData();
    renderFunctionsList();
    updateFunctionDropdowns();
    hideAddFunctionForm();
    
    showNotification('Funktion erfolgreich hinzugefügt!', 'success');
}

function renderPersonnelList() {
    const container = document.getElementById('personnel-list');
    if (!container) {
        return;
    }
    
    if (personnel.length === 0) {
        container.innerHTML = `
            <div class="personnel-item" style="grid-column: 1 / -1; text-align: center; padding: 2rem;">
                <h3>Noch kein Personal vorhanden</h3>
                <p>Klicken Sie auf "Personal hinzufügen" um das erste Personal anzulegen.</p>
            </div>
        `;
        return;
    }
    
    // Alphabetisch nach Nachname sortieren
    const sortedPersonnel = [...personnel].sort((a, b) => {
        const lastNameA = a.lastname.toLowerCase();
        const lastNameB = b.lastname.toLowerCase();
        if (lastNameA < lastNameB) return -1;
        if (lastNameA > lastNameB) return 1;
        // Bei gleichem Nachnamen nach Vorname sortieren
        const firstNameA = a.firstname.toLowerCase();
        const firstNameB = b.firstname.toLowerCase();
        return firstNameA.localeCompare(firstNameB);
    });
    
    container.innerHTML = sortedPersonnel.map(person => `
        <div class="personnel-item">
            <h3>${person.firstname} ${person.lastname}</h3>
            <div class="actions">
                <button class="edit-btn" onclick="editPersonnel(${person.id})">Bearbeiten</button>
                <button class="delete-btn" onclick="deletePersonnel(${person.id})">Löschen</button>
            </div>
        </div>
    `).join('');
}

function editPersonnel(id) {
    const person = personnel.find(p => p.id === id);
    if (!person) return;
    
    // Formular mit Daten füllen
    document.getElementById('personnel-firstname').value = person.firstname || '';
    document.getElementById('personnel-lastname').value = person.lastname || '';
    
    // Formular anzeigen
    showAddPersonnelForm();
    
    // Submit-Handler temporär ändern
    const form = document.getElementById('personnel-form');
    form.onsubmit = function(e) {
        e.preventDefault();
        
        const firstname = document.getElementById('personnel-firstname').value.trim();
        const lastname = document.getElementById('personnel-lastname').value.trim();
        
        if (!firstname || !lastname) {
            alert('Bitte geben Sie Vor- und Nachname ein.');
            return;
        }
        
        // Person aktualisieren
        person.firstname = firstname;
        person.lastname = lastname;
        
        saveData();
        renderPersonnelList();
        hideAddPersonnelForm();
        
        // Submit-Handler zurücksetzen
        form.onsubmit = handlePersonnelSubmit;
        
        showNotification('Personal erfolgreich aktualisiert!', 'success');
    };
}

function deletePersonnel(id) {
    if (confirm('Möchten Sie dieses Personal wirklich löschen?')) {
        personnel = personnel.filter(p => p.id !== id);
        saveData();
        renderPersonnelList();
        showNotification('Personal erfolgreich gelöscht!', 'success');
    }
}

// Mission Types Management
function showAddMissionTypeForm() {
    document.getElementById('add-mission-type-form').classList.remove('hidden');
    
    // Fokussiere das Eingabefeld
    setTimeout(() => {
        const input = document.getElementById('mission-type-name');
        if (input) {
            // console.log('Fokussiere Mission-Type-Formular Eingabefeld');
            input.focus();
        }
    }, 300);
}

function hideAddMissionTypeForm() {
    document.getElementById('add-mission-type-form').classList.add('hidden');
    document.getElementById('mission-type-form').reset();
}

function handleMissionTypeSubmit(e) {
    e.preventDefault();
    
    const name = document.getElementById('mission-type-name').value.trim();
    
    if (!name) {
        alert('Bitte geben Sie eine Einsatzart ein.');
        return;
    }
    
    // Prüfe auf Duplikate
    if (missionTypes.find(mt => mt.name.toLowerCase() === name.toLowerCase())) {
        alert('Diese Einsatzart existiert bereits.');
        return;
    }
    
    const newMissionType = {
        id: Date.now(),
        name: name,
        createdAt: new Date().toISOString()
    };
    
    missionTypes.push(newMissionType);
    saveData();
    renderMissionTypesList();
    hideAddMissionTypeForm();
    
    showNotification('Einsatzart erfolgreich hinzugefügt!', 'success');
}

function renderMissionTypesList() {
    const container = document.getElementById('mission-types-list');
    if (!container) {
        return;
    }
    
    if (missionTypes.length === 0) {
        container.innerHTML = '';
        return;
    }
    
    container.innerHTML = missionTypes.map(missionType => `
        <div class="mission-type-item">
            <h4>${missionType.name}</h4>
            <div class="actions">
                <button class="edit-btn" onclick="editMissionType(${missionType.id})">Bearbeiten</button>
                <button class="delete-btn" onclick="deleteMissionType(${missionType.id})">Löschen</button>
            </div>
        </div>
    `).join('');
}

function editMissionType(id) {
    const missionType = missionTypes.find(mt => mt.id === id);
    if (!missionType) return;
    
    document.getElementById('mission-type-name').value = missionType.name;
    showAddMissionTypeForm();
    
    const form = document.getElementById('mission-type-form');
    form.onsubmit = function(e) {
        e.preventDefault();
        
        const name = document.getElementById('mission-type-name').value.trim();
        
        if (!name) {
            alert('Bitte geben Sie eine Einsatzart ein.');
            return;
        }
        
        if (missionTypes.find(mt => mt.id !== id && mt.name.toLowerCase() === name.toLowerCase())) {
            alert('Diese Einsatzart existiert bereits.');
            return;
        }
        
        missionType.name = name;
        saveData();
        renderMissionTypesList();
        hideAddMissionTypeForm();
        
        form.onsubmit = handleMissionTypeSubmit;
        showNotification('Einsatzart erfolgreich aktualisiert!', 'success');
    };
}

function deleteMissionType(id) {
    if (confirm('Möchten Sie diese Einsatzart wirklich löschen?')) {
        missionTypes = missionTypes.filter(mt => mt.id !== id);
        saveData();
        renderMissionTypesList();
        showNotification('Einsatzart erfolgreich gelöscht!', 'success');
    }
}

function loadMissionTypes() {
    const select = document.getElementById('mission-type');
    if (!select) {
        return;
    }
    
    select.innerHTML = '<option value="">Einsatzart wählen</option>';
    
    missionTypes.forEach(missionType => {
        const option = document.createElement('option');
        option.value = missionType.name;
        option.textContent = missionType.name;
        select.appendChild(option);
    });
}

// Funktionen-Management
function showAddFunctionForm() {
    document.getElementById('add-function-form').classList.remove('hidden');
    currentEditingFunction = null;
    document.getElementById('function-form').reset();
    
    // Fokussiere das Eingabefeld
    setTimeout(() => {
        const firstInput = document.getElementById('function-name');
        if (firstInput) {
            firstInput.focus();
        }
    }, 300);
}

function hideAddFunctionForm() {
    document.getElementById('add-function-form').classList.add('hidden');
    document.getElementById('function-form').reset();
    currentEditingFunction = null;
}

function renderFunctionsList() {
    const container = document.getElementById('functions-list');
    if (!container) {
        return;
    }
    
    if (functions.length === 0) {
        container.innerHTML = '';
        return;
    }
    
    container.innerHTML = functions.map((func, index) => `
        <div class="function-item">
            <h4>${func}</h4>
            <div class="actions">
                <button class="edit-btn" onclick="editFunction(${index})">Bearbeiten</button>
                <button class="delete-btn" onclick="deleteFunction(${index})">Löschen</button>
            </div>
        </div>
    `).join('');
}

function editFunction(index) {
    const func = functions[index];
    if (!func) return;
    
    currentEditingFunction = index;
    document.getElementById('function-name').value = func;
    showAddFunctionForm();
    
    const form = document.getElementById('function-form');
    form.onsubmit = function(e) {
        e.preventDefault();
        
        const name = document.getElementById('function-name').value.trim();
        
        if (!name) {
            alert('Bitte geben Sie eine Funktion ein.');
            return;
        }
        
        if (functions.find((f, i) => i !== index && f.toLowerCase() === name.toLowerCase())) {
            alert('Diese Funktion existiert bereits.');
            return;
        }
        
        functions[index] = name;
        saveData();
        renderFunctionsList();
        updateFunctionDropdowns();
        hideAddFunctionForm();
        
        showNotification('Funktion erfolgreich bearbeitet!', 'success');
    };
}

function deleteFunction(index) {
    if (confirm('Möchten Sie diese Funktion wirklich löschen?')) {
        functions.splice(index, 1);
        saveData();
        renderFunctionsList();
        updateFunctionDropdowns();
        
        showNotification('Funktion erfolgreich gelöscht!', 'success');
    }
}

function updateFunctionDropdowns() {
    // Update alle Dropdowns im Einsatzbericht-Formular
    const functionSelects = document.querySelectorAll('.function-select');
    functionSelects.forEach(select => {
        const currentValue = select.value;
        const currentSelectedPersonnel = select.dataset.personId ? 
            (select.closest('.personnel-function-item') ? selectedPersonnel.find(p => p.id === parseInt(select.dataset.personId)) : null) : 
            null;
        
        // Speichere die aktuell ausgewählte Funktion
        const savedFunction = currentSelectedPersonnel ? currentSelectedPersonnel.function : '';
        
        // Füge die Optionen hinzu
        const functionsList = [
            "Einsatzleiter", "Gruppenführer", "Maschinist", "Angriffstrupp", "Wassertrupp",
            "Schlauchtrupp", "Atemschutzgeräteträger", "Sanitäter", "Funker", "Drehleiter",
            "Rüstwagen", "Löschfahrzeug", "Rettungsdienst", "Technische Hilfe", "Wasserversorgung",
            "Einsatzabschnitt", "Abschnittsleiter", "Zugführer", "Truppführer", "Melder",
            "Beobachter", "Sicherheitsposten"
        ];
        
        // Verwende die custom functions array wenn vorhanden
        const availableFunctions = functions.length > 0 ? functions : functionsList;
        
        // Erstelle neue Optionen
        const options = availableFunctions.map(func => 
            `<option value="${func}">${func}</option>`
        ).join('');
        
        select.innerHTML = '<option value="">Funktion wählen</option>' + options;
        
        // Setze die vorher ausgewählte Funktion
        if (savedFunction) {
            select.value = savedFunction;
        }
    });
}

// Fahrzeuge-Management
function showAddVehicleForm() {
    document.getElementById('add-vehicle-form').classList.remove('hidden');
    currentEditingVehicle = null;
    document.getElementById('vehicle-form').reset();
    
    // Fokussiere das Eingabefeld
    setTimeout(() => {
        const firstInput = document.getElementById('vehicle-name');
        if (firstInput) {
            firstInput.focus();
        }
    }, 300);
}

function hideAddVehicleForm() {
    document.getElementById('add-vehicle-form').classList.add('hidden');
    document.getElementById('vehicle-form').reset();
    currentEditingVehicle = null;
}

function renderVehiclesList() {
    const container = document.getElementById('vehicles-list');
    if (!container) {
        return;
    }
    
    if (vehicles.length === 0) {
        container.innerHTML = '';
        return;
    }
    
    container.innerHTML = vehicles.map((vehicle, index) => `
        <div class="vehicle-item">
            <h4>${vehicle.name}</h4>
            <small style="color: #6b7280;">Funkrufname: ${vehicle.callSign}</small>
            <div class="actions">
                <button class="edit-btn" onclick="editVehicle(${index})">Bearbeiten</button>
                <button class="delete-btn" onclick="deleteVehicle(${index})">Löschen</button>
            </div>
        </div>
    `).join('');
}

function editVehicle(index) {
    const vehicle = vehicles[index];
    if (!vehicle) return;
    
    currentEditingVehicle = index;
    document.getElementById('vehicle-name').value = vehicle.name;
    document.getElementById('vehicle-callsign').value = vehicle.callSign;
    showAddVehicleForm();
    
    const form = document.getElementById('vehicle-form');
    form.onsubmit = function(e) {
        e.preventDefault();
        
        const name = document.getElementById('vehicle-name').value.trim();
        const callSign = document.getElementById('vehicle-callsign').value.trim();
        
        if (!name || !callSign) {
            alert('Bitte geben Sie ein Fahrzeug und einen Funkrufnamen ein.');
            return;
        }
        
        if (vehicles.find((v, i) => i !== index && v.name.toLowerCase() === name.toLowerCase())) {
            alert('Dieses Fahrzeug existiert bereits.');
            return;
        }
        
        vehicles[index] = { id: vehicle.id, name: name, callSign: callSign };
        saveData();
        renderVehiclesList();
        hideAddVehicleForm();
        
        showNotification('Fahrzeug erfolgreich bearbeitet!', 'success');
    };
}

function deleteVehicle(index) {
    if (confirm('Möchten Sie dieses Fahrzeug wirklich löschen?')) {
        vehicles.splice(index, 1);
        saveData();
        renderVehiclesList();
        
        showNotification('Fahrzeug erfolgreich gelöscht!', 'success');
    }
}

function handleVehicleSubmit(e) {
    e.preventDefault();
    
    if (currentEditingVehicle !== null) {
        // Bearbeitung (wird in editVehicle behandelt)
        return;
    }
    
    const name = document.getElementById('vehicle-name').value.trim();
    const callSign = document.getElementById('vehicle-callsign').value.trim();
    
    if (!name || !callSign) {
        alert('Bitte geben Sie ein Fahrzeug und einen Funkrufnamen ein.');
        return;
    }
    
    if (vehicles.find(v => v.name.toLowerCase() === name.toLowerCase())) {
        alert('Dieses Fahrzeug existiert bereits.');
        return;
    }
    
    // Neue ID generieren
    const maxId = vehicles.length > 0 ? Math.max(...vehicles.map(v => v.id)) : 0;
    vehicles.push({ id: maxId + 1, name: name, callSign: callSign });
    saveData();
    renderVehiclesList();
    hideAddVehicleForm();
    
    showNotification('Fahrzeug erfolgreich hinzugefügt!', 'success');
}

// Vehicle Selector für Einsatzbericht
function showVehicleSelector() {
    const container = document.getElementById('vehicle-selector-list');
    
    if (!container) {
        alert('Vehicle Selector nicht gefunden!');
        return;
    }
    
    if (vehicles.length === 0) {
        alert('Bitte fügen Sie zuerst Fahrzeuge in den Einstellungen hinzu.');
        return;
    }
    
    container.innerHTML = vehicles.map(vehicle => `
        <div class="vehicle-selector-item" data-vehicle-name="${vehicle.name}" data-vehicle-callsign="${vehicle.callSign}">
            <h4>${vehicle.name}</h4>
            <small style="color: #6b7280;">${vehicle.callSign}</small>
        </div>
    `).join('');
    
    // Event Listener für Auswahl
    container.querySelectorAll('.vehicle-selector-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.stopPropagation();
            
            // Toggle selected class
            if (this.classList.contains('selected')) {
                this.classList.remove('selected');
                this.style.borderColor = '#e5e7eb';
                this.style.background = 'white';
            } else {
                this.classList.add('selected');
                this.style.borderColor = '#dc2626';
                this.style.background = '#fef2f2';
            }
        });
    });
    
    document.getElementById('vehicle-selector').classList.remove('hidden');
}

function hideVehicleSelector() {
    document.getElementById('vehicle-selector').classList.add('hidden');
    document.querySelectorAll('.vehicle-selector-item').forEach(item => {
        item.classList.remove('selected');
    });
}

function confirmVehicleSelection() {
    const selectedItems = document.querySelectorAll('.vehicle-selector-item.selected');
    
    if (selectedItems.length === 0) {
        alert('Bitte wählen Sie mindestens ein Fahrzeug aus.');
        return;
    }
    
    selectedItems.forEach(item => {
        const vehicleName = item.dataset.vehicleName;
        const vehicleCallsign = item.dataset.vehicleCallsign;
        
        // Prüfe ob Fahrzeug bereits ausgewählt ist
        if (!selectedVehicles.find(v => v.vehicle === vehicleName)) {
            selectedVehicles.push({
                vehicle: vehicleName,
                callSign: vehicleCallsign,
                personnel: []
            });
        }
    });
    
    renderSelectedVehicles();
    hideVehicleSelector();
    
    // Zeige Personal-Auswahl für das letzte Fahrzeug
    if (selectedVehicles.length > 0) {
        currentEditingVehicle = selectedVehicles.length - 1;
        showPersonnelSelectorForVehicle();
    }
}

function showPersonnelSelectorForVehicle() {
    if (currentEditingVehicle === null) return;
    
    const container = document.getElementById('personnel-selector-list');
    
    // Alphabetisch sortieren
    const sortedPersonnel = [...personnel].sort((a, b) => {
        const lastNameA = a.lastname.toLowerCase();
        const lastNameB = b.lastname.toLowerCase();
        if (lastNameA < lastNameB) return -1;
        if (lastNameA > lastNameB) return 1;
        const firstNameA = a.firstname.toLowerCase();
        const firstNameB = b.firstname.toLowerCase();
        return firstNameA.localeCompare(firstNameB);
    });
    
    // Prüfe welche Personen bereits für dieses Fahrzeug ausgewählt sind
    const currentVehiclePersonnel = selectedVehicles[currentEditingVehicle]?.personnel || [];
    const selectedIds = currentVehiclePersonnel.map(p => p.id);
    
    // Prüfe welche Personen bereits anderen Fahrzeugen zugewiesen sind
    const assignedPersonnelMap = new Map();
    selectedVehicles.forEach((vehicleData, idx) => {
        if (idx !== currentEditingVehicle) {
            vehicleData.personnel.forEach(person => {
                if (!assignedPersonnelMap.has(person.id)) {
                    assignedPersonnelMap.set(person.id, vehicleData.vehicle);
                }
            });
        }
    });
    
    if (sortedPersonnel.length === 0) {
        container.innerHTML = '<p style="text-align: center; padding: 2rem; color: #6b7280;">Kein Personal vorhanden</p>';
        return;
    }
    
    container.innerHTML = sortedPersonnel.map(person => {
        const isSelected = selectedIds.includes(person.id);
        const isAssignedToOtherVehicle = assignedPersonnelMap.has(person.id);
        const assignedVehicle = assignedPersonnelMap.get(person.id);
        
        if (isAssignedToOtherVehicle && !isSelected) {
            // Person ist anderem Fahrzeug zugewiesen
            return `
                <div class="personnel-selector-item disabled" data-id="${person.id}" style="opacity: 0.5; cursor: not-allowed;">
                    <h4>${person.firstname} ${person.lastname}</h4>
                    <small style="color: #dc2626; font-style: italic;">Zugewiesen: ${assignedVehicle}</small>
                </div>
            `;
        }
        
        return `
            <div class="personnel-selector-item ${isSelected ? 'selected' : ''}" data-id="${person.id}">
                <h4>${person.firstname} ${person.lastname}</h4>
            </div>
        `;
    }).join('');
    
    // Event Listener
    container.querySelectorAll('.personnel-selector-item').forEach(item => {
        // Skip disabled items
        if (item.classList.contains('disabled')) return;
        
        item.addEventListener('click', function(e) {
            e.stopPropagation();
            
            if (this.classList.contains('selected')) {
                this.classList.remove('selected');
                this.style.borderColor = '#e5e7eb';
                this.style.background = 'white';
            } else {
                this.classList.add('selected');
                this.style.borderColor = '#dc2626';
                this.style.background = '#fef2f2';
            }
        });
    });
    
    // Update Titel
    const modalTitle = container.closest('.form-overlay').querySelector('h3');
    if (modalTitle) {
        modalTitle.textContent = `Personal für ${selectedVehicles[currentEditingVehicle].vehicle} auswählen`;
    }
    
    document.getElementById('personnel-selector').classList.remove('hidden');
}

function confirmVehiclePersonnelSelection() {
    if (currentEditingVehicle === null) return;
    
    const selectedItems = document.querySelectorAll('.personnel-selector-item.selected');
    const selectedIds = Array.from(selectedItems).map(item => parseInt(item.dataset.id));
    
    // Entferne Personen die nicht mehr ausgewählt sind
    selectedVehicles[currentEditingVehicle].personnel = 
        selectedVehicles[currentEditingVehicle].personnel.filter(p => selectedIds.includes(p.id));
    
    // Füge neue ausgewählte Personen hinzu
    selectedItems.forEach(item => {
        const id = parseInt(item.dataset.id);
        const person = personnel.find(p => p.id === id);
        
        if (person && !selectedVehicles[currentEditingVehicle].personnel.find(p => p.id === id)) {
            selectedVehicles[currentEditingVehicle].personnel.push({
                ...person,
                function: '' // Funktion wird später zugewiesen
            });
        }
    });
    
    renderSelectedVehicles();
    hidePersonnelSelector();
    
    // Zeige Funktionszuweisung
    if (selectedVehicles[currentEditingVehicle].personnel.length > 0) {
        showFunctionAssignmentForVehicle();
    } else {
        currentEditingVehicle = null;
    }
}

function showFunctionAssignmentForVehicle() {
    if (currentEditingVehicle === null) return;
    
    const container = document.getElementById('function-assignment-list');
    const vehicle = selectedVehicles[currentEditingVehicle];
    
    container.innerHTML = vehicle.personnel.map(person => `
        <div class="personnel-function-item">
            <div class="personnel-name">${person.firstname} ${person.lastname}</div>
            <div class="function-selector">
                <select class="function-select" data-person-id="${person.id}">
                    <option value="">Funktion wählen</option>
                    ${functions.map(func => 
                        `<option value="${func}" ${person.function === func ? 'selected' : ''}>${func}</option>`
                    ).join('')}
                </select>
            </div>
        </div>
    `).join('');
    
    // Update Titel
    const modalTitle = container.closest('.form-overlay').querySelector('h3');
    if (modalTitle) {
        modalTitle.textContent = `Funktionen für ${vehicle.vehicle} zuweisen`;
    }
    
    document.getElementById('function-assignment').classList.remove('hidden');
}

function confirmVehicleFunctionAssignments() {
    if (currentEditingVehicle === null) return;
    
    const functionSelects = document.querySelectorAll('.function-select');
    let allAssigned = true;
    
    functionSelects.forEach(select => {
        const personId = parseInt(select.dataset.personId);
        const selectedFunction = select.value;
        
        if (!selectedFunction) {
            allAssigned = false;
            return;
        }
        
        const person = selectedVehicles[currentEditingVehicle].personnel.find(p => p.id === personId);
        if (person) {
            person.function = selectedFunction;
        }
    });
    
    if (!allAssigned) {
        alert('Bitte weisen Sie allen Personen eine Funktion zu.');
        return;
    }
    
    renderSelectedVehicles();
    hideFunctionAssignment();
    currentEditingVehicle = null;
    
    showNotification('Funktionen erfolgreich zugewiesen!', 'success');
}

function renderSelectedVehicles() {
    const container = document.getElementById('vehicles-assignment');
    
    if (selectedVehicles.length === 0) {
        container.innerHTML = '<p style="color: #6b7280; text-align: center; padding: 2rem;">Noch keine Fahrzeuge hinzugefügt</p>';
        return;
    }
    
    container.innerHTML = selectedVehicles.map((vehicleData, vehicleIndex) => `
        <div class="vehicle-assignment-item" style="margin-bottom: 1.5rem; padding: 1rem; background: #f8fafc; border-radius: 8px; border-left: 4px solid #3b82f6;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                <div>
                    <h3 style="margin: 0; color: #1f2937;">${vehicleData.vehicle}</h3>
                    ${vehicleData.callSign ? `<small style="color: #6b7280;">Funkrufname: ${vehicleData.callSign}</small>` : ''}
                </div>
                <div>
                    <button class="edit-btn" onclick="editVehiclePersonnel(${vehicleIndex})">Bearbeiten</button>
                    <button class="delete-btn" onclick="removeVehicleFromMission(${vehicleIndex})">Entfernen</button>
                </div>
            </div>
            <div class="vehicle-personnel-list">
                ${vehicleData.personnel.length === 0 ? 
                    '<p style="color: #6b7280; font-style: italic;">Noch kein Personal zugewiesen</p>' :
                    vehicleData.personnel.map(person => `
                        <div style="padding: 0.5rem; background: white; border-radius: 4px; margin-bottom: 0.5rem;">
                            ${person.firstname} ${person.lastname} - ${person.function || 'Keine Funktion'}
                        </div>
                    `).join('')
                }
            </div>
        </div>
    `).join('');
}

function editVehiclePersonnel(index) {
    currentEditingVehicle = index;
    showPersonnelSelectorForVehicle();
}

function removeVehicleFromMission(index) {
    selectedVehicles.splice(index, 1);
    renderSelectedVehicles();
}

function hideFunctionAssignment() {
    document.getElementById('function-assignment').classList.add('hidden');
}

function handleFunctionAssignmentConfirm() {
    // Prüfe ob wir im Vehicle-Kontext sind
    if (currentEditingVehicle !== null) {
        confirmVehicleFunctionAssignments();
    } else if (currentEditingPersonnel.length > 0) {
        // Im Edit-Kontext
        confirmAllFunctionAssignmentsForEdit();
    } else {
        // Im normalen Kontext (alte Funktionalität wird beibehalten)
        confirmAllFunctionAssignments();
    }
}

function handlePersonnelSelectionConfirm() {
    // Prüfe ob wir im Vehicle-Kontext sind
    if (currentEditingVehicle !== null) {
        confirmVehiclePersonnelSelection();
    } else if (currentEditingPersonnel.length > 0) {
        // Im Edit-Kontext
        confirmPersonnelSelectionForEdit();
    } else {
        // Im normalen Kontext (alte Funktionalität - wird nicht mehr verwendet)
        // confirmPersonnelSelection();
        alert('Diese Funktion wird nicht mehr verwendet. Bitte verwenden Sie die Fahrzeug-Funktion.');
    }
}

// Einsatzbericht-Verwaltung
function showPersonnelSelector() {
    if (personnel.length === 0) {
        alert('Bitte fügen Sie zuerst Personal hinzu.');
        return;
    }
    
    const container = document.getElementById('personnel-selector-list');
    
    // Alphabetisch nach Nachname sortieren
    const sortedPersonnel = [...personnel].sort((a, b) => {
        const lastNameA = a.lastname.toLowerCase();
        const lastNameB = b.lastname.toLowerCase();
        if (lastNameA < lastNameB) return -1;
        if (lastNameA > lastNameB) return 1;
        const firstNameA = a.firstname.toLowerCase();
        const firstNameB = b.firstname.toLowerCase();
        return firstNameA.localeCompare(firstNameB);
    });
    
    // Prüfe welche Personen bereits ausgewählt sind
    const selectedIds = selectedPersonnel.map(p => p.id);
    
    container.innerHTML = sortedPersonnel.map(person => {
        const isSelected = selectedIds.includes(person.id);
        return `
            <div class="personnel-selector-item ${isSelected ? 'selected' : ''}" data-id="${person.id}">
            <h4>${person.firstname} ${person.lastname}</h4>
        </div>
        `;
    }).join('');
    
    // Event Listener für Auswahl (mit stopPropagation um Konflikte zu vermeiden)
    container.querySelectorAll('.personnel-selector-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.stopPropagation(); // Verhindere Event-Bubbling
            
            // Toggle selected class
            if (this.classList.contains('selected')) {
                this.classList.remove('selected');
                // Forciere Styles-Update
                this.style.borderColor = '#e5e7eb';
                this.style.background = 'white';
                // console.log('=== TEST: Person abgewählt ===', this.querySelector('h4').textContent);
                // console.log('=== TEST: Klasse entfernt? ===', !this.classList.contains('selected'));
            } else {
                this.classList.add('selected');
                // Forciere Styles-Update
                this.style.borderColor = '#dc2626';
                this.style.background = '#fef2f2';
                // console.log('=== TEST: Person ausgewählt ===', this.querySelector('h4').textContent);
                // console.log('=== TEST: Klasse hinzugefügt? ===', this.classList.contains('selected'));
            }
        });
    });
    
    document.getElementById('personnel-selector').classList.remove('hidden');
}

function hidePersonnelSelector() {
    document.getElementById('personnel-selector').classList.add('hidden');
    // Auswahl zurücksetzen
    document.querySelectorAll('.personnel-selector-item').forEach(item => {
        item.classList.remove('selected');
    });
}

function confirmPersonnelSelection() {
    const selectedItems = document.querySelectorAll('.personnel-selector-item.selected');
    const selectedIds = Array.from(selectedItems).map(item => parseInt(item.dataset.id));
    
    // Entferne Personen die nicht mehr ausgewählt sind
    selectedPersonnel = selectedPersonnel.filter(p => selectedIds.includes(p.id));
    
    // Füge neue ausgewählte Personen hinzu
    selectedItems.forEach(item => {
        const id = parseInt(item.dataset.id);
        const person = personnel.find(p => p.id === id);
        
        if (person && !selectedPersonnel.find(p => p.id === id)) {
            selectedPersonnel.push({
                ...person,
                function: '' // Funktion wird später zugewiesen
            });
        }
    });
    
    renderSelectedPersonnel();
    hidePersonnelSelector();
    
    // Nur wenn Personen ausgewählt sind, zeige Funktionszuweisung
    if (selectedPersonnel.length > 0) {
    showFunctionAssignmentForAll();
    }
}

function renderSelectedPersonnel() {
    const container = document.getElementById('personnel-assignment');
    
    if (selectedPersonnel.length === 0) {
        container.innerHTML = '<p style="color: #6b7280; text-align: center; padding: 2rem;">Noch kein Personal ausgewählt</p>';
        return;
    }
    
    container.innerHTML = `
        <div class="assigned-personnel">
            ${selectedPersonnel.map(person => `
                <div class="assigned-personnel-item">
                    <span>${person.firstname} ${person.lastname} (${person.function})</span>
                    <button class="remove-btn" onclick="removePersonnelFromMission(${person.id})">×</button>
                </div>
            `).join('')}
        </div>
    `;
}

function removePersonnelFromMission(id) {
    selectedPersonnel = selectedPersonnel.filter(p => p.id !== id);
    renderSelectedPersonnel();
}

// Funktionen für dynamische Funktionszuweisung
function showFunctionAssignmentForAll() {
    if (selectedPersonnel.length === 0) return;
    
    renderFunctionAssignmentList();
    document.getElementById('function-assignment').classList.remove('hidden');
}

function hideFunctionAssignment() {
    document.getElementById('function-assignment').classList.add('hidden');
}

function renderFunctionAssignmentList() {
    const container = document.getElementById('function-assignment-list');
    
    const functionsList = [
        "Einsatzleiter", "Gruppenführer", "Maschinist", "Angriffstrupp", "Wassertrupp",
        "Schlauchtrupp", "Atemschutzgeräteträger", "Sanitäter", "Funker", "Drehleiter",
        "Rüstwagen", "Löschfahrzeug", "Rettungsdienst", "Technische Hilfe", "Wasserversorgung",
        "Einsatzabschnitt", "Abschnittsleiter", "Zugführer", "Truppführer", "Melder",
        "Beobachter", "Sicherheitsposten"
    ];
    
    // Verwende die custom functions array wenn vorhanden
    const availableFunctions = functions.length > 0 ? functions : functionsList;
    
    container.innerHTML = selectedPersonnel.map(person => `
        <div class="personnel-function-item">
            <div class="personnel-name">${person.firstname} ${person.lastname}</div>
            <div class="function-selector">
                <select class="function-select" data-person-id="${person.id}">
                    <option value="">Funktion wählen</option>
                    ${availableFunctions.map(func => 
                        `<option value="${func}" ${person.function === func ? 'selected' : ''}>${func}</option>`
                    ).join('')}
                </select>
            </div>
        </div>
    `).join('');
}

function confirmAllFunctionAssignments() {
    const functionSelects = document.querySelectorAll('.function-select');
    let allAssigned = true;
    
    functionSelects.forEach(select => {
        const personId = parseInt(select.dataset.personId);
        const selectedFunction = select.value;
        
        if (!selectedFunction) {
            allAssigned = false;
            return;
        }
        
        // Funktion der Person zuweisen
        const person = selectedPersonnel.find(p => p.id === personId);
        if (person) {
            person.function = selectedFunction;
        }
    });
    
    if (!allAssigned) {
        alert('Bitte weisen Sie allen Personen eine Funktion zu.');
        return;
    }
    
    renderSelectedPersonnel();
    hideFunctionAssignment();
    showNotification('Funktionen erfolgreich zugewiesen!', 'success');
}

function handleMissionSubmit(e) {
    e.preventDefault();
    
    const missionType = document.getElementById('mission-type').value;
    const location = document.getElementById('mission-location').value.trim();
    const description = document.getElementById('mission-description').value.trim();
    const startTime = document.getElementById('mission-start-time').value;
    const endTime = document.getElementById('mission-end-time').value;
    const duration = calculateDuration(startTime, endTime);
    const notes = document.getElementById('mission-notes').value.trim();
    
    if (!missionType || !location || !startTime || !endTime) {
        alert('Bitte füllen Sie alle Pflichtfelder aus.');
        return;
    }
    
    // Validiere Einsatzzeiten
    const timeValidation = validateMissionTimes(startTime, endTime);
    if (!timeValidation.valid) {
        alert(timeValidation.message);
        return;
    }
    
    if (selectedVehicles.length === 0) {
        alert('Bitte wählen Sie mindestens ein Fahrzeug aus.');
        return;
    }
    
    // Prüfe ob alle Fahrzeuge Personal haben
    let totalPersonnel = 0;
    for (const vehicleData of selectedVehicles) {
        totalPersonnel += vehicleData.personnel.length;
    }
    
    if (totalPersonnel === 0) {
        alert('Bitte weisen Sie mindestens einem Fahrzeug Personal zu.');
        return;
    }
    
    const newMission = {
        id: Date.now(),
        type: missionType,
        location: location,
        description: description,
        startTime: startTime,
        endTime: endTime,
        duration: duration ? parseInt(duration) : null,
        notes: notes,
        vehicles: [...selectedVehicles],
        createdAt: new Date().toISOString()
    };
    
    missions.push(newMission);
    saveData();
    clearMissionForm();
    
    showNotification('Einsatzbericht erfolgreich erstellt!', 'success');
    
    // Zur Berichte-Sektion wechseln
    showSection('reports');
}

function clearMissionForm() {
    document.getElementById('mission-form').reset();
    selectedVehicles = [];
    renderSelectedVehicles();
    
    // Setze Einsatzende auf aktuelle Zeit (Einsatzberichte werden nach dem Einsatz geschrieben)
    const now = new Date();
    const localEndDateTime = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('mission-end-time').value = localEndDateTime;
    
    // Setze Einsatzbeginn auf 1 Stunde vorher (realistische Einsatzdauer)
    const startTime = new Date(now.getTime() - 60 * 60 * 1000);
    const localStartDateTime = new Date(startTime.getTime() - startTime.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    document.getElementById('mission-start-time').value = localStartDateTime;
}

function renderReportsList() {
    const container = document.getElementById('reports-list');
    if (!container) {
        return;
    }
    
    if (missions.length === 0) {
        container.innerHTML = `
            <div class="report-item" style="text-align: center; padding: 2rem;">
                <h3>Noch keine Einsatzberichte vorhanden</h3>
                <p>Erstellen Sie den ersten Einsatzbericht über das Menü "Einsatz".</p>
            </div>
        `;
        return;
    }
    
    // Sortiere nach Datum (neueste zuerst)
    const sortedMissions = [...missions].sort((a, b) => new Date(b.startTime) - new Date(a.startTime));
    
    container.innerHTML = sortedMissions.map(mission => {
        const startDate = new Date(mission.startTime);
        const endDate = new Date(mission.endTime);
        const dateString = startDate.toLocaleDateString('de-DE');
        const startTimeString = startDate.toLocaleTimeString('de-DE', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        const endTimeString = endDate.toLocaleTimeString('de-DE', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        // Unterstütze sowohl alte (personnel) als auch neue (vehicles) Struktur
        let personnelDisplay = '';
        if (mission.vehicles) {
            // Neue Struktur mit Fahrzeugen
            personnelDisplay = mission.vehicles.map(vehicleData => {
                const personnelList = vehicleData.personnel.map(p => `${p.firstname} ${p.lastname} (${p.function})`).join(', ');
                const vehicleTitle = vehicleData.callSign ? `${vehicleData.vehicle} (${vehicleData.callSign})` : vehicleData.vehicle;
                return `<strong>${vehicleTitle}:</strong> ${personnelList}`;
            }).join('<br>');
        } else if (mission.personnel) {
            // Alte Struktur (Migration)
            personnelDisplay = mission.personnel.map(p => `${p.firstname} ${p.lastname} (${p.function})`).join(', ');
        }
        
        return `
            <div class="report-item">
                <div class="report-header">
                    <h3>${mission.type} - ${mission.location}</h3>
                    <div class="report-actions">
                        <button class="edit-report-btn" onclick="editMission(${mission.id})" title="Bericht bearbeiten">✏️</button>
                        <button class="delete-report-btn" onclick="deleteMission(${mission.id})" title="Bericht löschen">🗑️</button>
                    </div>
                </div>
                <div class="meta">
                    ${dateString} von ${startTimeString} bis ${endTimeString}
                    ${mission.duration ? ` • Dauer: ${formatDuration(mission.duration)}` : ''}
                </div>
                ${mission.description ? `<div class="description">${mission.description}</div>` : ''}
                <div class="personnel-summary">
                    <strong>Eingesetzte Fahrzeuge und Personal:</strong><br>
                    ${personnelDisplay}
                </div>
                ${mission.notes ? `<div style="margin-top: 1rem; font-style: italic;">Besondere Vorkommnisse: ${mission.notes}</div>` : ''}
            </div>
        `;
    }).join('');
}

function exportReports() {
    if (missions.length === 0) {
        alert('Keine Berichte zum Exportieren vorhanden.');
        return;
    }
    
    // CSV-Format erstellen
    let csvContent = "Einsatzart,Ort,Beschreibung,Datum,Beginn,Ende,Dauer (Min),Fahrzeuge und Personal,Besondere Vorkommnisse\n";
    
    missions.forEach(mission => {
        const startDate = new Date(mission.startTime);
        const endDate = new Date(mission.endTime);
        const dateString = startDate.toLocaleDateString('de-DE');
        const startTimeString = startDate.toLocaleTimeString('de-DE', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        const endTimeString = endDate.toLocaleTimeString('de-DE', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        // Unterstütze sowohl alte als auch neue Struktur
        let personnelList = '';
        if (mission.vehicles) {
            // Neue Struktur
            personnelList = mission.vehicles.map(vehicleData => {
                const personnel = vehicleData.personnel.map(p => `${p.firstname} ${p.lastname} (${p.function})`).join('; ');
                const vehicleTitle = vehicleData.callSign ? `${vehicleData.vehicle} (${vehicleData.callSign})` : vehicleData.vehicle;
                return `${vehicleTitle}: ${personnel}`;
            }).join(' || ');
        } else if (mission.personnel) {
            // Alte Struktur
            personnelList = mission.personnel.map(p => `${p.firstname} ${p.lastname} (${p.function})`).join('; ');
        }
        
        csvContent += `"${mission.type}","${mission.location}","${mission.description || ''}","${dateString}","${startTimeString}","${endTimeString}","${formatDuration(mission.duration)}","${personnelList}","${mission.notes || ''}"\n`;
    });
    
    // Datei herunterladen
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `einsatzberichte_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showNotification('Berichte erfolgreich exportiert!', 'success');
}

// Mission Bearbeiten und Löschen
function editMission(missionId) {
    const mission = missions.find(m => m.id === missionId);
    if (!mission) return;
    
    currentEditingMission = mission;
    currentEditingPersonnel = [...mission.personnel];
    
    // Formular mit Daten füllen
    document.getElementById('edit-mission-type').value = mission.type;
    document.getElementById('edit-mission-location').value = mission.location;
    document.getElementById('edit-mission-description').value = mission.description || '';
    document.getElementById('edit-mission-start-time').value = mission.startTime;
    document.getElementById('edit-mission-end-time').value = mission.endTime;
    
    // Aktualisiere Dauer-Anzeige
    updateDurationDisplay(mission.startTime, mission.endTime, 'edit-duration-text');
    document.getElementById('edit-mission-notes').value = mission.notes || '';
    
    // Personal laden
    loadMissionTypesForEdit();
    renderEditPersonnelAssignment();
    
    // Modal anzeigen
    document.getElementById('edit-mission-modal').classList.remove('hidden');
}

function hideEditMissionModal() {
    document.getElementById('edit-mission-modal').classList.add('hidden');
    currentEditingMission = null;
    currentEditingPersonnel = [];
}

function loadMissionTypesForEdit() {
    const select = document.getElementById('edit-mission-type');
    select.innerHTML = '<option value="">Einsatzart wählen</option>';
    
    missionTypes.forEach(missionType => {
        const option = document.createElement('option');
        option.value = missionType.name;
        option.textContent = missionType.name;
        select.appendChild(option);
    });
}

function renderEditPersonnelAssignment() {
    const container = document.getElementById('edit-personnel-assignment');
    
    if (currentEditingPersonnel.length === 0) {
        container.innerHTML = '<p style="color: #6b7280; text-align: center; padding: 2rem;">Noch kein Personal ausgewählt</p>';
        return;
    }
    
    container.innerHTML = `
        <div class="assigned-personnel">
            ${currentEditingPersonnel.map(person => `
                <div class="assigned-personnel-item">
                    <span>${person.firstname} ${person.lastname} (${person.function})</span>
                    <button class="remove-btn" onclick="removePersonnelFromEditMission(${person.id})">×</button>
                </div>
            `).join('')}
        </div>
    `;
}

function removePersonnelFromEditMission(id) {
    currentEditingPersonnel = currentEditingPersonnel.filter(p => p.id !== id);
    renderEditPersonnelAssignment();
}

function showPersonnelSelectorForEdit() {
    if (personnel.length === 0) {
        alert('Bitte fügen Sie zuerst Personal hinzu.');
        return;
    }
    
    const container = document.getElementById('personnel-selector-list');
    
    // Alphabetisch nach Nachname sortieren
    const sortedPersonnel = [...personnel].sort((a, b) => {
        const lastNameA = a.lastname.toLowerCase();
        const lastNameB = b.lastname.toLowerCase();
        if (lastNameA < lastNameB) return -1;
        if (lastNameA > lastNameB) return 1;
        const firstNameA = a.firstname.toLowerCase();
        const firstNameB = b.firstname.toLowerCase();
        return firstNameA.localeCompare(firstNameB);
    });
    
    // Prüfe welche Personen bereits ausgewählt sind
    const selectedIds = currentEditingPersonnel.map(p => p.id);
    
    container.innerHTML = sortedPersonnel.map(person => {
        const isSelected = selectedIds.includes(person.id);
        return `
            <div class="personnel-selector-item ${isSelected ? 'selected' : ''}" data-id="${person.id}">
            <h4>${person.firstname} ${person.lastname}</h4>
        </div>
        `;
    }).join('');
    
    // Event Listener für Auswahl (mit stopPropagation um Konflikte zu vermeiden)
    container.querySelectorAll('.personnel-selector-item').forEach(item => {
        item.addEventListener('click', function(e) {
            e.stopPropagation(); // Verhindere Event-Bubbling
            
            // Toggle selected class
            if (this.classList.contains('selected')) {
                this.classList.remove('selected');
                // Forciere Styles-Update
                this.style.borderColor = '#e5e7eb';
                this.style.background = 'white';
                // console.log('Person abgewählt (Edit):', this.querySelector('h4').textContent);
            } else {
                this.classList.add('selected');
                // Forciere Styles-Update
                this.style.borderColor = '#dc2626';
                this.style.background = '#fef2f2';
                // console.log('Person ausgewählt (Edit):', this.querySelector('h4').textContent);
            }
        });
    });
    
    document.getElementById('personnel-selector').classList.remove('hidden');
}

function confirmPersonnelSelectionForEdit() {
    const selectedItems = document.querySelectorAll('.personnel-selector-item.selected');
    const selectedIds = Array.from(selectedItems).map(item => parseInt(item.dataset.id));
    
    // Entferne Personen die nicht mehr ausgewählt sind
    currentEditingPersonnel = currentEditingPersonnel.filter(p => selectedIds.includes(p.id));
    
    // Füge neue ausgewählte Personen hinzu
    selectedItems.forEach(item => {
        const id = parseInt(item.dataset.id);
        const person = personnel.find(p => p.id === id);
        
        if (person && !currentEditingPersonnel.find(p => p.id === id)) {
            currentEditingPersonnel.push({
                ...person,
                function: '' // Funktion wird später zugewiesen
            });
        }
    });
    
    renderEditPersonnelAssignment();
    hidePersonnelSelector();
    
    // Nur wenn Personen ausgewählt sind, zeige Funktionszuweisung
    if (currentEditingPersonnel.length > 0) {
    showFunctionAssignmentForEdit();
    }
}

function showFunctionAssignmentForEdit() {
    if (currentEditingPersonnel.length === 0) return;
    
    renderFunctionAssignmentListForEdit();
    document.getElementById('function-assignment').classList.remove('hidden');
}

function renderFunctionAssignmentListForEdit() {
    const container = document.getElementById('function-assignment-list');
    
    container.innerHTML = currentEditingPersonnel.map(person => `
        <div class="personnel-function-item">
            <div class="personnel-name">${person.firstname} ${person.lastname}</div>
            <div class="function-selector">
                <select class="function-select" data-person-id="${person.id}">
                    <option value="">Funktion wählen</option>
                    <option value="Einsatzleiter" ${person.function === 'Einsatzleiter' ? 'selected' : ''}>Einsatzleiter</option>
                    <option value="Gruppenführer" ${person.function === 'Gruppenführer' ? 'selected' : ''}>Gruppenführer</option>
                    <option value="Maschinist" ${person.function === 'Maschinist' ? 'selected' : ''}>Maschinist</option>
                    <option value="Angriffstrupp" ${person.function === 'Angriffstrupp' ? 'selected' : ''}>Angriffstrupp</option>
                    <option value="Wassertrupp" ${person.function === 'Wassertrupp' ? 'selected' : ''}>Wassertrupp</option>
                    <option value="Schlauchtrupp" ${person.function === 'Schlauchtrupp' ? 'selected' : ''}>Schlauchtrupp</option>
                    <option value="Atemschutzgeräteträger" ${person.function === 'Atemschutzgeräteträger' ? 'selected' : ''}>Atemschutzgeräteträger</option>
                    <option value="Sanitäter" ${person.function === 'Sanitäter' ? 'selected' : ''}>Sanitäter</option>
                    <option value="Funker" ${person.function === 'Funker' ? 'selected' : ''}>Funker</option>
                    <option value="Drehleiter" ${person.function === 'Drehleiter' ? 'selected' : ''}>Drehleiter</option>
                    <option value="Rüstwagen" ${person.function === 'Rüstwagen' ? 'selected' : ''}>Rüstwagen</option>
                    <option value="Löschfahrzeug" ${person.function === 'Löschfahrzeug' ? 'selected' : ''}>Löschfahrzeug</option>
                    <option value="Rettungsdienst" ${person.function === 'Rettungsdienst' ? 'selected' : ''}>Rettungsdienst</option>
                    <option value="Technische Hilfe" ${person.function === 'Technische Hilfe' ? 'selected' : ''}>Technische Hilfe</option>
                    <option value="Wasserversorgung" ${person.function === 'Wasserversorgung' ? 'selected' : ''}>Wasserversorgung</option>
                    <option value="Einsatzabschnitt" ${person.function === 'Einsatzabschnitt' ? 'selected' : ''}>Einsatzabschnitt</option>
                    <option value="Abschnittsleiter" ${person.function === 'Abschnittsleiter' ? 'selected' : ''}>Abschnittsleiter</option>
                    <option value="Zugführer" ${person.function === 'Zugführer' ? 'selected' : ''}>Zugführer</option>
                    <option value="Truppführer" ${person.function === 'Truppführer' ? 'selected' : ''}>Truppführer</option>
                    <option value="Melder" ${person.function === 'Melder' ? 'selected' : ''}>Melder</option>
                    <option value="Beobachter" ${person.function === 'Beobachter' ? 'selected' : ''}>Beobachter</option>
                    <option value="Sicherheitsposten" ${person.function === 'Sicherheitsposten' ? 'selected' : ''}>Sicherheitsposten</option>
                </select>
            </div>
        </div>
    `).join('');
}

function confirmAllFunctionAssignmentsForEdit() {
    const functionSelects = document.querySelectorAll('.function-select');
    let allAssigned = true;
    
    functionSelects.forEach(select => {
        const personId = parseInt(select.dataset.personId);
        const selectedFunction = select.value;
        
        if (!selectedFunction) {
            allAssigned = false;
            return;
        }
        
        // Funktion der Person zuweisen
        const person = currentEditingPersonnel.find(p => p.id === personId);
        if (person) {
            person.function = selectedFunction;
        }
    });
    
    if (!allAssigned) {
        alert('Bitte weisen Sie allen Personen eine Funktion zu.');
        return;
    }
    
    renderEditPersonnelAssignment();
    hideFunctionAssignment();
    showNotification('Funktionen erfolgreich zugewiesen!', 'success');
}

function handleEditMissionSubmit(e) {
    e.preventDefault();
    
    if (!currentEditingMission) return;
    
    const missionType = document.getElementById('edit-mission-type').value;
    const location = document.getElementById('edit-mission-location').value.trim();
    const description = document.getElementById('edit-mission-description').value.trim();
    const startTime = document.getElementById('edit-mission-start-time').value;
    const endTime = document.getElementById('edit-mission-end-time').value;
    const duration = calculateDuration(startTime, endTime);
    const notes = document.getElementById('edit-mission-notes').value.trim();
    
    if (!missionType || !location || !startTime || !endTime) {
        alert('Bitte füllen Sie alle Pflichtfelder aus.');
        return;
    }
    
    // Validiere Einsatzzeiten
    const timeValidation = validateMissionTimes(startTime, endTime);
    if (!timeValidation.valid) {
        alert(timeValidation.message);
        return;
    }
    
    if (currentEditingPersonnel.length === 0) {
        alert('Bitte wählen Sie mindestens ein Personal aus.');
        return;
    }
    
    // Mission aktualisieren
    currentEditingMission.type = missionType;
    currentEditingMission.location = location;
    currentEditingMission.description = description;
    currentEditingMission.startTime = startTime;
    currentEditingMission.endTime = endTime;
    currentEditingMission.duration = duration ? parseInt(duration) : null;
    currentEditingMission.notes = notes;
    currentEditingMission.personnel = [...currentEditingPersonnel];
    
    saveData();
    renderReportsList();
    hideEditMissionModal();
    
    showNotification('Einsatzbericht erfolgreich aktualisiert!', 'success');
}

function deleteMission(missionId) {
    const mission = missions.find(m => m.id === missionId);
    if (!mission) return;
    
    currentEditingMission = mission;
    document.getElementById('delete-password').value = '';
    document.getElementById('delete-mission-modal').classList.remove('hidden');
}

function hideDeleteMissionModal() {
    document.getElementById('delete-mission-modal').classList.add('hidden');
    currentEditingMission = null;
}

function handleDeleteMissionSubmit(e) {
    e.preventDefault();
    
    const password = document.getElementById('delete-password').value;
    
    // Verwende konfigurierbares Lösch-Passwort
    const correctPassword = appSettings.deletePassword || 'feuerwehr123';
    
    if (password !== correctPassword) {
        alert(`Falsches Passwort!\n\nKorrektes Passwort: ${correctPassword}`);
        return;
    }
    
    if (!currentEditingMission) return;
    
    missions = missions.filter(m => m.id !== currentEditingMission.id);
    saveData();
    renderReportsList();
    hideDeleteMissionModal();
    
    showNotification('Einsatzbericht erfolgreich gelöscht!', 'success');
}

// Datenverwaltung
function saveData() {
    // console.log('Speichere Daten...');
    // console.log('AppSettings:', appSettings);
    localStorage.setItem('firefighter_personnel', JSON.stringify(personnel));
    localStorage.setItem('firefighter_missions', JSON.stringify(missions));
    localStorage.setItem('firefighter_mission_types', JSON.stringify(missionTypes));
    localStorage.setItem('firefighter_functions', JSON.stringify(functions));
    localStorage.setItem('firefighter_vehicles', JSON.stringify(vehicles));
    localStorage.setItem('firefighter_settings', JSON.stringify(appSettings));
    // console.log('Einstellungen gespeichert:', JSON.stringify(appSettings));
}

function loadData() {
    const savedPersonnel = localStorage.getItem('firefighter_personnel');
    const savedMissions = localStorage.getItem('firefighter_missions');
    const savedMissionTypes = localStorage.getItem('firefighter_mission_types');
    const savedFunctions = localStorage.getItem('firefighter_functions');
    const savedVehicles = localStorage.getItem('firefighter_vehicles');
    const savedSettings = localStorage.getItem('firefighter_settings');
    
    if (savedPersonnel) {
        personnel = JSON.parse(savedPersonnel);
        
        // Migration für alte Daten (nur Name -> Vor- und Nachname)
        personnel = personnel.map(person => {
            if (person.name && !person.firstname && !person.lastname) {
                const nameParts = person.name.trim().split(' ');
                return {
                    ...person,
                    firstname: nameParts[0] || '',
                    lastname: nameParts.slice(1).join(' ') || '',
                    name: undefined // Entferne das alte Feld
                };
            }
            return person;
        });
    }
    
    if (savedMissions) {
        missions = JSON.parse(savedMissions);
        
        // Migration für Personal in Missionen
        missions = missions.map(mission => {
            if (mission.personnel) {
                mission.personnel = mission.personnel.map(person => {
                    if (person.name && !person.firstname && !person.lastname) {
                        const nameParts = person.name.trim().split(' ');
                        return {
                            ...person,
                            firstname: nameParts[0] || '',
                            lastname: nameParts.slice(1).join(' ') || '',
                            name: undefined
                        };
                    }
                    return person;
                });
            }
            return mission;
        });
    }
    
    if (savedSettings) {
        appSettings = JSON.parse(savedSettings);
        // console.log('Einstellungen geladen:', appSettings);
    } else {
        // console.log('Keine gespeicherten Einstellungen gefunden');
    }
    
    // Stelle sicher, dass Standard-Passwörter gesetzt sind
    if (!appSettings.settingsPassword) {
        appSettings.settingsPassword = 'feuerwehr123';
    }
    if (!appSettings.deletePassword) {
        appSettings.deletePassword = 'feuerwehr123';
    }
    
    if (savedMissionTypes) {
        missionTypes = JSON.parse(savedMissionTypes);
    } else {
        // Standard-Einsatzarten hinzufügen
        missionTypes = [
            { id: 1, name: 'Brand', createdAt: new Date().toISOString() },
            { id: 2, name: 'Technische Hilfeleistung', createdAt: new Date().toISOString() },
            { id: 3, name: 'Verkehrsunfall', createdAt: new Date().toISOString() },
            { id: 4, name: 'Wasserschaden', createdAt: new Date().toISOString() },
            { id: 5, name: 'Ölspur', createdAt: new Date().toISOString() },
            { id: 6, name: 'Tierrettung', createdAt: new Date().toISOString() },
            { id: 7, name: 'Sonstiges', createdAt: new Date().toISOString() }
        ];
    }
    
    if (savedFunctions) {
        functions = JSON.parse(savedFunctions);
    }
    
    if (savedVehicles) {
        vehicles = JSON.parse(savedVehicles);
    }
    
    // Speichere migrierte Daten
    saveData();
}

// Benachrichtigungen
function showNotification(message, type = 'info') {
    // Einfache Benachrichtigung mit alert (kann später durch ein schöneres System ersetzt werden)
    if (type === 'success') {
        // Grüne Benachrichtigung simulieren
        // console.log('✅ ' + message);
    } else if (type === 'error') {
        // console.log('❌ ' + message);
    } else {
        // console.log('ℹ️ ' + message);
    }
}

// Keyboard Shortcuts für Touchscreen-Optimierung
document.addEventListener('keydown', function(e) {
    // ESC-Taste zum Schließen von Modals
    if (e.key === 'Escape') {
        const overlays = document.querySelectorAll('.form-overlay:not(.hidden)');
        overlays.forEach(overlay => {
            overlay.classList.add('hidden');
        });
    }
});

// Touch-Events für bessere Touchscreen-Unterstützung
document.addEventListener('touchstart', function(e) {
    // Verhindere Doppel-Tap-Zoom
    if (e.touches.length > 1) {
        e.preventDefault();
    }
}, { passive: false });

// Alle komplexen Tastatur-Funktionen entfernt - verwende einfache Lösung

// Service Worker für Offline-Funktionalität (optional)
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.register('/sw.js')
            .then(function(registration) {
                // console.log('ServiceWorker registration successful');
            })
            .catch(function(err) {
                // console.log('ServiceWorker registration failed');
            });
    });
}
