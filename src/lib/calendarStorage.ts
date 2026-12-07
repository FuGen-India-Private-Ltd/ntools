// Calendar, Planner, Study Deadlines & Localized Holidays Manager
// Certified Karnataka State Government Gazette & Bengaluru Drik Panchang Reference

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // "YYYY-MM-DD"
  startTime?: string; // "09:00"
  endTime?: string; // "10:30"
  category: 'birthday' | 'anniversary' | 'study' | 'work' | 'personal' | 'deadline' | 'holiday';
  description?: string;
  isCompleted?: boolean;
  isWished?: boolean; // For birthdays: whether the user has marked as wished
  wishedDate?: string; // Date or timestamp when marked as wished
}

export interface HolidayItem {
  date: string; // "YYYY-MM-DD" or "MM-DD"
  name: string;
  kannadaName: string;
  type: 'public' | 'cultural' | 'regional';
}

// Fixed annual solar holidays that occur on the same day every year in Karnataka & India
export const FIXED_ANNUAL_HOLIDAYS: HolidayItem[] = [
  { date: '01-01', name: "New Year's Day", kannadaName: 'ಹೊಸ ವರ್ಷದ ದಿನ 🎊', type: 'public' },
  { date: '01-14', name: 'Makara Sankranti / Pongal / Suggi Habba', kannadaName: 'ಮಕರ ಸಂಕ್ರಾಂತಿ (ಎಳ್ಳು-ಬೆಲ್ಲ / ಸುಗ್ಗಿ ಹಬ್ಬ) 🌾', type: 'public' },
  { date: '01-26', name: 'Republic Day', kannadaName: 'ಗಣರಾಜ್ಯೋತ್ಸವ 🇮🇳', type: 'public' },
  { date: '04-14', name: 'Dr. B.R. Ambedkar Jayanti', kannadaName: 'ಡಾ. ಬಿ.ಆರ್. ಅಂಬೇಡ್ಕರ್ ಜಯಂತಿ ⚖️', type: 'public' },
  { date: '05-01', name: 'May Day / Labor Day', kannadaName: 'ಕಾರ್ಮಿಕರ ದಿನಾಚರಣೆ ⚒️', type: 'public' },
  { date: '08-15', name: 'Independence Day', kannadaName: 'ಸ್ವಾತಂತ್ರ್ಯ ದಿನಾಚರಣೆ 🇮🇳', type: 'public' },
  { date: '10-02', name: 'Mahatma Gandhi Jayanti', kannadaName: 'ಮಹಾತ್ಮ ಗಾಂಧಿ ಜಯಂತಿ 🕊️', type: 'public' },
  { date: '11-01', name: 'Kannada Rajyotsava', kannadaName: 'ಕನ್ನಡ ರಾಜ್ಯೋತ್ಸವ (ಕರ್ನಾಟಕ ರಚನಾ ಸಂಭ್ರಮ) 🟡🔴', type: 'public' },
  { date: '12-25', name: 'Christmas Day', kannadaName: 'ಕ್ರಿಸ್‌ಮಸ್ ಹಬ್ಬ 🎄', type: 'public' },
];

// Year-specific lunar/Panchanga calendar festival dates (Accurate Karnataka State & Bangalore Panchang)
export const YEAR_SPECIFIC_FESTIVALS: Record<number, HolidayItem[]> = {
  2024: [
    { date: '2024-03-08', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2024-03-25', name: 'Holi Festival of Colors / Kamadahana', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ / ಕಾಮದಹನ 🎨', type: 'cultural' },
    { date: '2024-03-29', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2024-04-09', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ಕ್ರೋಧಿ ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2024-04-11', name: 'Khutub-E-Ramzan / Eid-ul-Fitr', kannadaName: 'ರಂಜಾನ್ ಹಬ್ಬ (ಈದ್) 🌙', type: 'public' },
    { date: '2024-04-17', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2024-04-21', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2024-05-10', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2024-06-17', name: 'Bakrid (Eid-al-Adha)', kannadaName: 'ಬಕ್ರೀದ್ ಹಬ್ಬ 🕌', type: 'public' },
    { date: '2024-07-17', name: 'Last Day of Moharram', kannadaName: 'ಮೊಹರಂ ☪️', type: 'public' },
    { date: '2024-08-09', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2024-08-16', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2024-08-26', name: 'Sri Krishna Janmashtami (Gokulashtami)', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ 🦚', type: 'cultural' },
    { date: '2024-09-06', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2024-09-07', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2024-09-16', name: 'Eid Milad', kannadaName: 'ಈದ್ ಮಿಲಾದ್ 🌙', type: 'public' },
    { date: '2024-09-17', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ (ಗಣೇಶ ವಿಸರ್ಜನೆ) 🌊', type: 'cultural' },
    { date: '2024-10-02', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ 🌾', type: 'public' },
    { date: '2024-10-11', name: 'Maha Navami / Ayudha Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ 🛠️', type: 'public' },
    { date: '2024-10-12', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2024-10-17', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2024-10-31', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ (ದೀಪಾವಳಿ ತೈಲಾಭ್ಯಂಜನ) 🪔', type: 'public' },
    { date: '2024-11-01', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2024-11-02', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2024-11-18', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2024-12-07', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
  2025: [
    { date: '2025-02-26', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2025-03-14', name: 'Holi Festival of Colors / Kamadahana', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ / ಕಾಮದಹನ 🎨', type: 'cultural' },
    { date: '2025-03-30', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ವಿಶ್ವಾವಸು ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2025-03-31', name: 'Khutub-E-Ramzan / Eid-ul-Fitr', kannadaName: 'ರಂಜಾನ್ ಹಬ್ಬ (ಈದ್) 🌙', type: 'public' },
    { date: '2025-04-06', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2025-04-10', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2025-04-18', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2025-04-30', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2025-05-12', name: 'Buddha Purnima', kannadaName: 'ಬುದ್ಧ ಪೂರ್ಣಿಮೆ ☸️', type: 'cultural' },
    { date: '2025-06-07', name: 'Bakrid (Eid-al-Adha)', kannadaName: 'ಬಕ್ರೀದ್ ಹಬ್ಬ 🕌', type: 'public' },
    { date: '2025-07-06', name: 'Last Day of Moharram', kannadaName: 'ಮೊಹರಂ ☪️', type: 'public' },
    { date: '2025-07-29', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2025-08-08', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2025-08-16', name: 'Sri Krishna Janmashtami', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ 🦚', type: 'cultural' },
    { date: '2025-08-26', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2025-08-27', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2025-09-05', name: 'Eid Milad', kannadaName: 'ಮಿಲಾದ್-ಉನ್-ನಬಿ 🌙', type: 'public' },
    { date: '2025-09-06', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ (ಗಣೇಶ ವಿಸರ್ಜನೆ) 🌊', type: 'cultural' },
    { date: '2025-09-21', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ (ಸರ್ವಪಿತೃ ಅಮಾವಾಸ್ಯೆ) 🌾', type: 'public' },
    { date: '2025-09-22', name: 'Navaratri Prarambha (Dasara Begins)', kannadaName: 'ನವರಾತ್ರಿ ಪ್ರಾರಂಭ (ದಸರಾ ಘಟಸ್ಥಾಪನೆ) 🚩', type: 'cultural' },
    { date: '2025-10-01', name: 'Maha Navami / Ayudha Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ 🛠️', type: 'public' },
    { date: '2025-10-02', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2025-10-07', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2025-10-20', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ (ದೀಪಾವಳಿ ಎಣ್ಣೆ ಸ್ನಾನ) 🪔', type: 'public' },
    { date: '2025-10-21', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2025-10-22', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2025-11-08', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2025-11-26', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
  2026: [
    { date: '2026-02-15', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2026-03-03', name: 'Holi Festival of Colors / Kamadahana', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ / ಕಾಮದಹನ 🎨', type: 'cultural' },
    { date: '2026-03-19', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ಪರಾಭವ ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2026-03-20', name: 'Khutub-E-Ramzan / Eid-ul-Fitr', kannadaName: 'ರಂಜಾನ್ ಹಬ್ಬ (ಈದ್) 🌙', type: 'public' },
    { date: '2026-03-26', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2026-03-31', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2026-04-02', name: 'Hanuman Jayanti', kannadaName: 'ಶ್ರೀ ಹನುಮ ಜಯಂತಿ 🚩', type: 'cultural' },
    { date: '2026-04-03', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2026-04-20', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2026-05-02', name: 'Buddha Purnima', kannadaName: 'ಬುದ್ಧ ಪೂರ್ಣಿಮೆ ☸️', type: 'cultural' },
    { date: '2026-05-27', name: 'Bakrid (Eid-al-Adha)', kannadaName: 'ಬಕ್ರೀದ್ ಹಬ್ಬ 🕌', type: 'public' },
    { date: '2026-06-26', name: 'Last Day of Moharram', kannadaName: 'ಮೊಹರಂ ☪️', type: 'public' },
    { date: '2026-07-29', name: 'Guru Purnima / Vyasa Purnima', kannadaName: 'ಗುರು ಪೂರ್ಣಿಮೆ 🙏', type: 'cultural' },
    { date: '2026-08-17', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2026-08-21', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2026-08-26', name: 'Milad-un-Nabi (Eid Milad)', kannadaName: 'ಈದ್ ಮಿಲಾದ್ 🌙', type: 'public' },
    { date: '2026-09-04', name: 'Sri Krishna Janmashtami (Gokulashtami)', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ (ಗೋಕುಲಾಷ್ಟಮಿ) 🦚', type: 'cultural' },
    { date: '2026-09-13', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2026-09-14', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2026-09-26', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ (ಗಣೇಶ ವಿಸರ್ಜನೆ) 🌊', type: 'cultural' },
    { date: '2026-10-10', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ (ಸರ್ವಪಿತೃ ಅಮಾವಾಸ್ಯೆ) 🌾', type: 'public' },
    { date: '2026-10-11', name: 'Navaratri Prarambha (Dasara Begins)', kannadaName: 'ನವರಾತ್ರಿ ಪ್ರಾರಂಭ (ಮೈಸೂರು ದಸರಾ ಘಟಸ್ಥಾಪನೆ) 🚩', type: 'cultural' },
    { date: '2026-10-20', name: 'Maha Navami / Ayudha Pooja / Saraswati Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ / ಸರಸ್ವತಿ ಪೂಜೆ 📚🛠️', type: 'public' },
    { date: '2026-10-21', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2026-10-26', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2026-11-08', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ (ದೀಪಾವಳಿ ಎಣ್ಣೆ ಸ್ನಾನ) 🪔', type: 'public' },
    { date: '2026-11-08', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2026-11-09', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋವುಗಳ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2026-11-27', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2026-12-15', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
  2027: [
    { date: '2027-03-06', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2027-03-22', name: 'Holi Festival of Colors', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ 🎨', type: 'cultural' },
    { date: '2027-03-26', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2027-04-07', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ಪ್ಲವಂಗ ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2027-04-16', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2027-04-20', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2027-05-09', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2027-08-07', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2027-08-13', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2027-08-25', name: 'Sri Krishna Janmashtami', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ 🦚', type: 'cultural' },
    { date: '2027-09-03', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2027-09-04', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2027-09-14', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ 🌊', type: 'cultural' },
    { date: '2027-09-29', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ 🌾', type: 'public' },
    { date: '2027-10-09', name: 'Maha Navami / Ayudha Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ 🛠️', type: 'public' },
    { date: '2027-10-10', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2027-10-15', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2027-10-28', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ 🪔', type: 'public' },
    { date: '2027-10-29', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2027-10-30', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2027-11-16', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2027-12-04', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
  2028: [
    { date: '2028-02-23', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2028-03-11', name: 'Holi Festival of Colors', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ 🎨', type: 'cultural' },
    { date: '2028-03-27', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ಕೀಲಕ ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2028-04-04', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2028-04-08', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2028-04-14', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2028-04-28', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2028-07-27', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2028-08-04', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2028-08-13', name: 'Sri Krishna Janmashtami', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ 🦚', type: 'cultural' },
    { date: '2028-08-22', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2028-08-23', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2028-09-02', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ 🌊', type: 'cultural' },
    { date: '2028-09-18', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ 🌾', type: 'public' },
    { date: '2028-09-26', name: 'Maha Navami / Ayudha Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ 🛠️', type: 'public' },
    { date: '2028-09-27', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2028-10-03', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2028-10-16', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ 🪔', type: 'public' },
    { date: '2028-10-17', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2028-10-18', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2028-11-05', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2028-11-22', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
  2029: [
    { date: '2029-02-12', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2029-03-01', name: 'Holi Festival of Colors', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ 🎨', type: 'cultural' },
    { date: '2029-03-15', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ಸೌಮ್ಯ ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2029-03-24', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2029-03-27', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2029-03-30', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2029-04-16', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2029-08-15', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2029-08-24', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2029-09-02', name: 'Sri Krishna Janmashtami', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ 🦚', type: 'cultural' },
    { date: '2029-09-10', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2029-09-11', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2029-09-22', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ 🌊', type: 'cultural' },
    { date: '2029-10-07', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ 🌾', type: 'public' },
    { date: '2029-10-15', name: 'Maha Navami / Ayudha Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ 🛠️', type: 'public' },
    { date: '2029-10-16', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2029-10-22', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2029-11-04', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ 🪔', type: 'public' },
    { date: '2029-11-05', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2029-11-06', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2029-11-23', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2029-12-11', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
  2030: [
    { date: '2030-03-03', name: 'Maha Shivaratri', kannadaName: 'ಮಹಾ ಶಿವರಾತ್ರಿ 🕉️', type: 'cultural' },
    { date: '2030-03-20', name: 'Holi Festival of Colors', kannadaName: 'ಹೋಳಿ ಹಬ್ಬ 🎨', type: 'cultural' },
    { date: '2030-04-03', name: 'Chandramana Ugadi (Kannada New Year)', kannadaName: 'ಯುಗಾದಿ ಹಬ್ಬ (ಸಾಧಾರಣ ನಾಮ ಸಂವತ್ಸರ) 🥭', type: 'public' },
    { date: '2030-04-12', name: 'Sri Rama Navami', kannadaName: 'ಶ್ರೀ ರಾಮ ನವಮಿ 🏹', type: 'cultural' },
    { date: '2030-04-16', name: 'Mahaveera Jayanti', kannadaName: 'ಮಹಾವೀರ ಜಯಂತಿ 🕊️', type: 'public' },
    { date: '2030-04-19', name: 'Good Friday', kannadaName: 'ಗುಡ್ ಫ್ರೈಡೇ ✝️', type: 'public' },
    { date: '2030-05-05', name: 'Basava Jayanti & Akshaya Tritiya', kannadaName: 'ಬಸವ ಜಯಂತಿ & ಅಕ್ಷಯ ತೃತೀಯ 🐂', type: 'public' },
    { date: '2030-08-04', name: 'Nagara Panchami', kannadaName: 'ನಾಗರ ಪಂಚಮಿ 🐍', type: 'cultural' },
    { date: '2030-08-09', name: 'Varamahalakshmi Vrata', kannadaName: 'ವರಮಹಾಲಕ್ಷ್ಮಿ ವ್ರತ (ಕನ್ನಡ ನಾಡಹಬ್ಬ) 🪷', type: 'cultural' },
    { date: '2030-08-21', name: 'Sri Krishna Janmashtami', kannadaName: 'ಶ್ರೀ ಕೃಷ್ಣ ಜನ್ಮಾಷ್ಟಮಿ 🦚', type: 'cultural' },
    { date: '2030-08-31', name: 'Swarna Gauri Habba', kannadaName: 'ಸ್ವರ್ಣ ಗೌರಿ ಹಬ್ಬ (ಗೌರಿ ತದಿಗೆ) 🌺', type: 'cultural' },
    { date: '2030-09-01', name: 'Varasiddhi Vinayaka Vrata / Ganesh Chaturthi', kannadaName: 'ವರಸಿದ್ಧಿ ವಿನಾಯಕ ವ್ರತ (ಗಣೇಶ ಚತುರ್ಥಿ) 🐘', type: 'public' },
    { date: '2030-09-11', name: 'Anantha Chaturdashi (Ganesh Visarjan)', kannadaName: 'ಅನಂತ ಚತುರ್ದಶಿ 🌊', type: 'cultural' },
    { date: '2030-09-26', name: 'Mahalaya Amavasye', kannadaName: 'ಮಹಾಲಯ ಅಮಾವಾಸ್ಯೆ 🌾', type: 'public' },
    { date: '2030-10-05', name: 'Maha Navami / Ayudha Pooja', kannadaName: 'ಮಹಾ ನವಮಿ / ಆಯುಧ ಪೂಜೆ 🛠️', type: 'public' },
    { date: '2030-10-06', name: 'Vijaya Dashami (Mysore Dasara Jumboo Savari)', kannadaName: 'ವಿಜಯದಶಮಿ (ಮೈಸೂರು ದಸರಾ ಜಂಬೂ ಸವಾರಿ) 🐘🏹', type: 'public' },
    { date: '2030-10-11', name: 'Maharshi Valmiki Jayanti', kannadaName: 'ಮಹರ್ಷಿ ವಾಲ್ಮೀಕಿ ಜಯಂತಿ 📜', type: 'public' },
    { date: '2030-10-25', name: 'Naraka Chaturdashi', kannadaName: 'ನರಕ ಚತುರ್ದಶಿ 🪔', type: 'public' },
    { date: '2030-10-26', name: 'Lakshmi Puja (Deepavali)', kannadaName: 'ಲಕ್ಷ್ಮೀ ಪೂಜೆ (ದೀಪಾವಳಿ ದೀಪೋತ್ಸವ) ✨', type: 'cultural' },
    { date: '2030-10-27', name: 'Balipadyami / Gopuja', kannadaName: 'ಬಲಿಪಾಡ್ಯಮಿ (ಗೋ ಪೂಜೆ) 🐄', type: 'public' },
    { date: '2030-11-13', name: 'Bhakta Kanakadasa Jayanti', kannadaName: 'ಭಕ್ತ ಕನಕದಾಸ ಜಯಂತಿ 🪕', type: 'public' },
    { date: '2030-12-01', name: 'Subrahmanya Shashti (Kukke Shashti)', kannadaName: 'ಸುಬ್ರಹ್ಮಣ್ಯ ಷಷ್ಠಿ (ಕುಕ್ಕೆ / ಘಾಟಿ ಷಷ್ಠಿ) 🦚', type: 'cultural' },
  ],
};

const holidaysByYearCache = new Map<number, HolidayItem[]>();
const holidaysByMonthCache = new Map<string, { day: number; holiday: HolidayItem }[]>();
const holidayDateMapCache = new Map<number, Map<string, HolidayItem>>();

export function getHolidaysForYear(year: number): HolidayItem[] {
  const cached = holidaysByYearCache.get(year);
  if (cached) return cached;

  const fixed = FIXED_ANNUAL_HOLIDAYS.map((h) => ({
    ...h,
    date: `${year}-${h.date}`,
  }));
  const specific = YEAR_SPECIFIC_FESTIVALS[year] || [];
  const map = new Map<string, HolidayItem>();
  fixed.forEach((h) => map.set(h.date, h));
  specific.forEach((h) => {
    const existing = map.get(h.date);
    if (existing) {
      map.set(h.date, {
        date: h.date,
        name: `${existing.name} & ${h.name}`,
        kannadaName: `${existing.kannadaName} & ${h.kannadaName}`,
        type: existing.type === 'public' || h.type === 'public' ? 'public' : 'cultural',
      });
    } else {
      map.set(h.date, h);
    }
  });
  const sorted = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
  
  holidaysByYearCache.set(year, sorted);
  
  // Also build quick date lookup map
  const dateMap = new Map<string, HolidayItem>();
  sorted.forEach((item) => dateMap.set(item.date, item));
  holidayDateMapCache.set(year, dateMap);

  return sorted;
}

// Master collection for 2026 for backward compatibility with static imports
export const KARNATAKA_INDIAN_HOLIDAYS: HolidayItem[] = getHolidaysForYear(2026).map((h) => ({
  ...h,
  date: h.date.slice(5), // "MM-DD"
}));

const CALENDAR_STORAGE_KEY = 'app_calendar_events_v1';

export function getStoredCalendarEvents(): CalendarEvent[] {
  try {
    const raw = localStorage.getItem(CALENDAR_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function saveStoredCalendarEvents(events: CalendarEvent[]) {
  try {
    localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(events));
  } catch (e) {
    console.error('Failed to save calendar events', e);
  }
}

export function getHolidaysForMonth(year: number, monthIndex: number): { day: number; holiday: HolidayItem }[] {
  const cacheKey = `${year}-${monthIndex}`;
  const cached = holidaysByMonthCache.get(cacheKey);
  if (cached) return cached;

  const monthStr = (monthIndex + 1).toString().padStart(2, '0');
  const targetPrefix = `${year}-${monthStr}-`;
  const yearHolidays = getHolidaysForYear(year);

  const results: { day: number; holiday: HolidayItem }[] = [];
  yearHolidays.forEach((h) => {
    if (h.date.startsWith(targetPrefix)) {
      const day = parseInt(h.date.slice(targetPrefix.length), 10);
      results.push({ day, holiday: h });
    }
  });

  const sorted = results.sort((a, b) => a.day - b.day);
  holidaysByMonthCache.set(cacheKey, sorted);
  return sorted;
}

export function getHolidayForDate(year: number, monthIndex: number, day: number): HolidayItem | undefined {
  const monthStr = (monthIndex + 1).toString().padStart(2, '0');
  const dayStr = day.toString().padStart(2, '0');
  const fullDate = `${year}-${monthStr}-${dayStr}`;
  
  if (!holidayDateMapCache.has(year)) {
    getHolidaysForYear(year);
  }
  return holidayDateMapCache.get(year)?.get(fullDate);
}

export function toLocalISODate(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface UpcomingEventSummary {
  title: string;
  daysRemaining: number;
  dateFormatted: string;
  category: CalendarEvent['category'];
  isBirthday?: boolean;
}

export function getNextUpcomingEvent(events: CalendarEvent[], currentDate = new Date()): UpcomingEventSummary | null {
  const todayStr = toLocalISODate(currentDate);
  const currentYear = currentDate.getFullYear();

  // Combine user events and localized holidays
  const allCandidates: { title: string; date: Date; category: CalendarEvent['category'] }[] = [];

  for (const e of events) {
    if (e.isCompleted) continue;
    if (e.category === 'birthday' || e.category === 'anniversary') {
      const md = e.date.slice(5);
      const thisYearDate = `${currentYear}-${md}`;
      if (thisYearDate >= todayStr) {
        allCandidates.push({
          title: `${e.title}${e.category === 'birthday' ? ' 🎂' : ' 💍'}`,
          date: new Date(thisYearDate + 'T00:00:00'),
          category: e.category,
        });
      } else {
        allCandidates.push({
          title: `${e.title}${e.category === 'birthday' ? ' 🎂' : ' 💍'}`,
          date: new Date(`${currentYear + 1}-${md}T00:00:00`),
          category: e.category,
        });
      }
    } else {
      if (e.date >= todayStr) {
        allCandidates.push({
          title: e.title,
          date: new Date(e.date + 'T00:00:00'),
          category: e.category,
        });
      }
    }
  }

  // Also include the current and upcoming year's Karnataka holidays
  const holidays = [
    ...getHolidaysForYear(currentYear),
    ...getHolidaysForYear(currentYear + 1),
  ];
  for (const h of holidays) {
    if (h.date >= todayStr) {
      allCandidates.push({
        title: `${h.name} (${h.kannadaName})`,
        date: new Date(h.date + 'T00:00:00'),
        category: 'holiday',
      });
    }
  }

  if (allCandidates.length === 0) return null;

  allCandidates.sort((a, b) => a.date.getTime() - b.date.getTime());
  const next = allCandidates[0];

  const diffTime = next.date.getTime() - new Date(todayStr + 'T00:00:00').getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  return {
    title: next.title,
    daysRemaining: diffDays,
    dateFormatted: next.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    category: next.category,
    isBirthday: next.category === 'birthday',
  };
}

export interface PriorDayAlert {
  id: string;
  title: string;
  category: CalendarEvent['category'];
  date: string;
  time?: string;
  isTomorrow: boolean;
  isToday: boolean;
  isBirthday: boolean;
  isWished?: boolean;
  event?: CalendarEvent;
  message?: string;
}

export type PriorDayNotificationItem = PriorDayAlert;

export function getTomorrowDateString(currentDate = new Date()): string {
  const tomorrow = new Date(currentDate);
  tomorrow.setDate(tomorrow.getDate() + 1);
  return toLocalISODate(tomorrow);
}

export function getTodayDateString(currentDate = new Date()): string {
  return toLocalISODate(currentDate);
}

export function isBirthdayWishedForCurrentYear(evt: CalendarEvent, currentYear = new Date().getFullYear()): boolean {
  if (!evt.isWished) return false;
  if (!evt.wishedDate) return true;
  return evt.wishedDate.startsWith(currentYear.toString());
}

export function getUpcomingPriorDayAlerts(
  events: CalendarEvent[],
  currentDate = new Date()
): PriorDayAlert[] {
  const todayStr = getTodayDateString(currentDate);
  const tomorrowStr = getTomorrowDateString(currentDate);
  const currentYear = currentDate.getFullYear();
  const todayMonthDay = todayStr.slice(5); // "MM-DD"
  const tomorrowMonthDay = tomorrowStr.slice(5); // "MM-DD"
  const results: PriorDayAlert[] = [];

  events.forEach((e) => {
    if (e.isCompleted) return;
    const isBirthday = e.category === 'birthday';
    const isAnniversary = e.category === 'anniversary';

    let isToday = false;
    let isTomorrow = false;

    if (isBirthday || isAnniversary) {
      // Yearly recurrence: match month-day
      const evtMonthDay = e.date.slice(5);
      isToday = evtMonthDay === todayMonthDay;
      isTomorrow = evtMonthDay === tomorrowMonthDay;
    } else {
      isToday = e.date === todayStr;
      isTomorrow = e.date === tomorrowStr;
    }

    if (isToday || isTomorrow) {
      const isWished = isBirthday ? isBirthdayWishedForCurrentYear(e, currentYear) : e.isWished;
      results.push({
        id: e.id,
        title: e.title,
        category: e.category,
        date: isBirthday || isAnniversary ? `${currentYear}-${e.date.slice(5)}` : e.date,
        time: e.startTime,
        isTomorrow,
        isToday,
        isBirthday,
        isWished,
        event: e,
        message: isBirthday
          ? (isTomorrow ? `🎂 Tomorrow is ${e.title}'s Birthday! Don't forget to wish them.` : `🎉 Today is ${e.title}'s Birthday!`)
          : (isTomorrow ? `📌 Reminder: "${e.title}" is scheduled for tomorrow.` : `⏰ Today: "${e.title}" at ${e.startTime || 'Scheduled time'}.`),
      });
    }
  });

  return results;
}

export function markEventCompleted(id: string): CalendarEvent[] {
  const current = getStoredCalendarEvents();
  const todayIso = toLocalISODate(new Date());
  const updated = current.map((evt) => {
    if (evt.id === id) {
      if (evt.category === 'birthday') {
        return {
          ...evt,
          isWished: true,
          wishedDate: todayIso,
        };
      }
      return {
        ...evt,
        isCompleted: true,
      };
    }
    return evt;
  });
  saveStoredCalendarEvents(updated);
  return updated;
}
