const { ipcRenderer } = require('electron');
const Store = require('electron-store');
const fs = require('fs');
const path = require('path');
const { app } = require('electron').remote;

const store = new Store();
const sdsDataPath = path.join(app.getPath('userData'), 'sds-data');

// Ensure the data directory exists
if (!fs.existsSync(sdsDataPath)) {
    fs.mkdirSync(sdsDataPath);
}

document.addEventListener('DOMContentLoaded', () => {
    // --- GHS Data ---
    let ghsData = {};
    let ghsLangData = {};
    const baseGhsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'ghs-data.json'), 'utf8'));

    function loadGhsLanguage(lang) {
        let filePath = `ghs-data.${lang}.json`;
        if (lang === 'en') {
             ghsLangData = { h_phrases: baseGhsData.h_phrases, p_phrases: baseGhsData.p_phrases };
             return;
        }
        try {
            const ghsDataRaw = fs.readFileSync(path.join(__dirname, filePath), 'utf8');
            ghsLangData = JSON.parse(ghsDataRaw);
        } catch (error) {
            console.error(`Failed to load ${filePath}:`, error);
            // Fallback to English GHS data
            ghsLangData = { h_phrases: baseGhsData.h_phrases, p_phrases: baseGhsData.p_phrases };
        }
    }


    // --- DOM Elements ---
    const languageSelect = document.getElementById('language');
    const sdsTitle = document.getElementById('sds-title');
    const sdsSubtitle = document.getElementById('sds-subtitle');
    const logoInput = document.getElementById('logo');
    const logoPreview = document.getElementById('logo-preview');
    const sdsSectionsContainer = document.getElementById('sds-sections');
    const sdsList = document.getElementById('sds-list');
    const saveSdsButton = document.getElementById('save-sds');
    const newSdsButton = document.getElementById('new-sds');
    const exportDraftButton = document.getElementById('export-draft');
    const exportOfficialButton = document.getElementById('export-official');
    const hPhraseSelect = document.getElementById('h-phrase-select');
    const pPhraseList = document.getElementById('p-phrase-list');
    const pictogramList = document.getElementById('pictogram-list');
    const searchInput = document.getElementById('search');
    let currentSdsKey = null;

    // --- TRANSLATIONS AND UI LOGIC ---
     const translations = {
        vn: {
            title: 'TÀI LIỆU AN TOÀN HÓA CHẤT',
            subtitle: 'Soạn thảo theo tiêu chuẩn GHS',
            productKey: 'Mã Key:',
            productName: 'Tên sản phẩm:',
            revision: 'Lần chỉnh sửa:',
            prepDate: 'Ngày soạn thảo:',
            revisionDate: 'Ngày chỉnh sửa:',
            requester: 'Người yêu cầu:'
        },
        en: {
            title: 'SAFETY DATA SHEET',
            subtitle: 'Prepared in accordance with GHS',
            productKey: 'Product Key:',
            productName: 'Product Name:',
            revision: 'Revision:',
            prepDate: 'Initial preparation date:',
            revisionDate: 'Revision date:',
            requester: 'Requester:'
        },
        cn: {
            title: '化学品安全技术说明书',
            subtitle: '按照 GB/T16483, GB/T17519 编制',
            productKey: '产品代码:',
            productName: '产品名称:',
            revision: '版本:',
            prepDate: '最初编制日期:',
            revisionDate: '修订日期:',
            requester: '请求者:'
        }
    };

    const sectionTitles = {
        en: ["1: Identification", "2: Hazard(s) identification", "3: Composition/information on ingredients", "4: First-aid measures", "5: Fire-fighting measures", "6: Accidental release measures", "7: Handling and storage", "8: Exposure controls/personal protection", "9: Physical and chemical properties", "10: Stability and reactivity", "11: Toxicological information", "12: Ecological information", "13: Disposal considerations", "14: Transport information", "15: Regulatory information", "16: Other information"],
        vn: ["1: Nhận dạng hóa chất", "2: Nhận dạng các mối nguy hại", "3: Thành phần/thông tin về các thành phần", "4: Biện pháp sơ cứu", "5: Biện pháp chữa cháy", "6: Biện pháp xử lý khi có sự cố tràn đổ", "7: Cất giữ và bảo quản", "8: Kiểm soát phơi nhiễm/bảo vệ cá nhân", "9: Đặc tính lý hóa", "10: Độ ổn định và khả năng phản ứng", "11: Thông tin độc tính", "12: Thông tin sinh thái", "13: Biện pháp thải bỏ", "14: Thông tin vận chuyển", "15: Thông tin quy định", "16: Thông tin khác"],
        cn: ["1: 化学品及企业标识", "2: 危险性概述", "3: 成分/组成信息", "4: 急救措施", "5: 消防措施", "6: 泄漏应急处理", "7: 操作处置与储存", "8: 接触控制/个体防护", "9: 理化特性", "10: 稳定性和反应性", "11: 毒理学信息", "12: 生态学信息", "13: 废弃处置", "14: 运输信息", "15: 法规信息", "16: 其他信息"]
    };

    function updateLanguage(lang) {
        const t = translations[lang];
        sdsTitle.textContent = t.title;
        sdsSubtitle.textContent = t.subtitle;
        document.querySelector('label[for="product-key"]').textContent = t.productKey;
        document.querySelector('label[for="product-name"]').textContent = t.productName;
        document.querySelector('label[for="revision"]').textContent = t.revision;
        document.querySelector('label[for="prep-date"]').textContent = t.prepDate;
        document.querySelector('label[for="revision-date"]').textContent = t.revisionDate;
        document.querySelector('label[for="requester"]').textContent = t.requester;
        loadGhsLanguage(lang);
        updateSectionTitles(lang);
        populateHPhraseSelector();
        updateGHSDisplays();
    }

    function generateSDSSections(lang) {
        sdsSectionsContainer.innerHTML = ''; // Clear existing sections
        sectionTitles[lang].forEach((title, index) => {
            const section = document.createElement('div');
            section.classList.add('sds-section');
            section.innerHTML = `<h3>${title}</h3><textarea data-section-id="${index + 1}" placeholder="Enter details for section ${index + 1}"></textarea>`;
            sdsSectionsContainer.appendChild(section);
        });
    }

    function updateSectionTitles(lang) {
        const sectionsData = Array.from(sdsSectionsContainer.querySelectorAll('textarea')).map(ta => ta.value);
        generateSDSSections(lang);
        const newTextareas = sdsSectionsContainer.querySelectorAll('textarea');
        sectionsData.forEach((data, index) => {
            if (newTextareas[index]) newTextareas[index].value = data;
        });
    }

    // --- GHS LOGIC ---
    function populateHPhraseSelector() {
        hPhraseSelect.innerHTML = '';
        if (!ghsLangData.h_phrases) return;
        for (const [code, phrase] of Object.entries(ghsLangData.h_phrases)) {
            const option = document.createElement('option');
            option.value = code;
            option.textContent = `${code}: ${phrase}`;
            hPhraseSelect.appendChild(option);
        }
    }

    function updateGHSDisplays() {
        const selectedHPhrases = Array.from(hPhraseSelect.selectedOptions).map(opt => opt.value);

        const associatedPictograms = new Set();
        selectedHPhrases.forEach(hCode => {
            if (baseGhsData.h_phrase_pictogram_map[hCode]) {
                baseGhsData.h_phrase_pictogram_map[hCode].forEach(pCode => associatedPictograms.add(pCode));
            }
        });

        pictogramList.innerHTML = '';
        associatedPictograms.forEach(pCode => {
            const pictogramData = baseGhsData.pictograms[pCode];
            if (pictogramData) {
                const imgContainer = document.createElement('div');
                imgContainer.classList.add('pictogram');
                imgContainer.title = `${pCode}: ${pictogramData.name}`;
                imgContainer.textContent = pCode;
                pictogramList.appendChild(imgContainer);
            }
        });

        const section2Textarea = sdsSectionsContainer.querySelector('textarea[data-section-id="2"]');
        if (section2Textarea) {
            const hPhrasesText = selectedHPhrases.map(code => `${code}: ${ghsLangData.h_phrases[code]}`).join('\n');
            section2Textarea.value = hPhrasesText;
        }
    }


    // --- DATA MANAGEMENT AND STORAGE LOGIC ---

    function getFormData() {
        const sections = {};
        sdsSectionsContainer.querySelectorAll('textarea').forEach(ta => {
            sections[ta.dataset.sectionId] = ta.value;
        });

        return {
            productKey: document.getElementById('product-key').value,
            productName: document.getElementById('product-name').value,
            revision: parseInt(document.getElementById('revision').value, 10),
            prepDate: document.getElementById('prep-date').value,
            revisionDate: document.getElementById('revision-date').value,
            requester: document.getElementById('requester').value,
            language: languageSelect.value,
            logo: logoPreview.src,
            hPhrases: Array.from(hPhraseSelect.selectedOptions).map(opt => opt.value),
            sections: sections
        };
    }

    function setFormData(data) {
        document.getElementById('product-key').value = data.productKey || '';
        document.getElementById('product-name').value = data.productName || '';
        document.getElementById('revision').value = data.revision || 0;
        document.getElementById('prep-date').value = data.prepDate || '';
        document.getElementById('revision-date').value = data.revisionDate || '';
        document.getElementById('requester').value = data.requester || '';

        const lang = data.language || 'vn';
        languageSelect.value = lang;
        updateLanguage(lang);

        if (data.logo && data.logo !== '#') {
            logoPreview.src = data.logo;
            logoPreview.style.display = 'block';
        } else {
            logoPreview.src = '#';
            logoPreview.style.display = 'none';
        }

        const textareas = sdsSectionsContainer.querySelectorAll('textarea');
        textareas.forEach(ta => {
            ta.value = data.sections[ta.dataset.sectionId] || '';
        });

        hPhraseSelect.querySelectorAll('option').forEach(opt => {
            opt.selected = (data.hPhrases || []).includes(opt.value);
        });
        updateGHSDisplays();
    }

    function clearForm() {
        setFormData({
            productKey: '',
            productName: '',
            revision: 0,
            prepDate: new Date().toISOString().split('T')[0],
            revisionDate: '',
            requester: '',
            language: 'vn',
            logo: '#',
            hPhrases: [],
            sections: {}
        });
        currentSdsKey = null;
        document.getElementById('product-key').readOnly = false;
    }

    function renderSdsList(filter = '') {
        const sdsIndex = store.get('sdsIndex', []);
        sdsList.innerHTML = '';
        const filteredIndex = sdsIndex.filter(item =>
            item.key.toLowerCase().includes(filter.toLowerCase()) ||
            item.name.toLowerCase().includes(filter.toLowerCase())
        );

        filteredIndex.forEach(item => {
            const li = document.createElement('li');
            li.textContent = `${item.key}: ${item.name}`;
            li.dataset.key = item.key;
            li.addEventListener('click', () => loadSds(item.key));
            sdsList.appendChild(li);
        });
    }

    function saveSds(incrementRevision = false) {
        const data = getFormData();
        const productKey = data.productKey;

        if (!productKey) {
            alert('Product Key is required to save.');
            return;
        }

        const sdsIndex = store.get('sdsIndex', []);
        const existingSds = sdsIndex.find(item => item.key === productKey);

        if (incrementRevision) {
             data.revision = (parseInt(data.revision, 10) || 0) + 1;
        } else if (currentSdsKey !== productKey && existingSds) {
            alert(`SDS with Key "${productKey}" already exists.`);
            return;
        }

        if(currentSdsKey !== productKey && !existingSds){
            data.revision = 0;
            data.prepDate = new Date().toISOString().split('T')[0];
        }

        data.revisionDate = new Date().toISOString().split('T')[0];

        const filePath = path.join(sdsDataPath, `${productKey}.json`);
        fs.writeFileSync(filePath, JSON.stringify(data, null, 2));

        if (!existingSds) {
            sdsIndex.push({ key: productKey, name: data.productName, path: filePath });
        } else {
            existingSds.name = data.productName;
        }

        store.set('sdsIndex', sdsIndex);
        renderSdsList();
        currentSdsKey = productKey;
        document.getElementById('product-key').readOnly = true;
        document.getElementById('revision').value = data.revision;
        document.getElementById('revision-date').value = data.revisionDate;
        alert(`SDS "${productKey}" saved successfully!`);
    }

    function loadSds(key) {
        const sdsIndex = store.get('sdsIndex', []);
        const sdsToLoad = sdsIndex.find(item => item.key === key);
        if (sdsToLoad) {
            try {
                const data = JSON.parse(fs.readFileSync(sdsToLoad.path, 'utf8'));
                setFormData(data);
                currentSdsKey = key;
                document.getElementById('product-key').readOnly = true;
            } catch (error) {
                console.error("Failed to load SDS file:", error);
                alert(`Error loading SDS: ${key}`);
            }
        }
    }

    // --- PDF Export and Revision Logic ---
    function exportPdf(isOfficial) {
        if (isOfficial) {
            if (confirm('Are you sure you want to export the official version? This will lock the current version.')) {
                saveSds(true);
                ipcRenderer.send('print-to-pdf');
            }
        } else {
            ipcRenderer.send('print-to-pdf');
        }
    }


    // --- EVENT LISTENERS ---
    languageSelect.addEventListener('change', (e) => updateLanguage(e.target.value));
    logoInput.addEventListener('change', function() {
        if (this.files && this.files[0]) {
            const reader = new FileReader();
            reader.onload = (e) => {
                logoPreview.src = e.target.result;
                logoPreview.style.display = 'block';
            };
            reader.readAsDataURL(this.files[0]);
        }
    });
    saveSdsButton.addEventListener('click', () => saveSds(false));
    newSdsButton.addEventListener('click', clearForm);
    exportDraftButton.addEventListener('click', () => exportPdf(false));
    exportOfficialButton.addEventListener('click', () => exportPdf(true));
    hPhraseSelect.addEventListener('change', updateGHSDisplays);
    searchInput.addEventListener('input', (e) => renderSdsList(e.target.value));

    // --- INITIALIZATION ---
    renderSdsList();
    clearForm();
});
