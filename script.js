document.addEventListener('DOMContentLoaded', () => {
    const formatTemplateInput = document.getElementById('formatTemplate');
    const exportAndCopyBtn = document.getElementById('exportAndCopyBtn');
    const previewContainer = document.getElementById('previewContainer');
    const previewBox = document.getElementById('previewBox');
    const exportDbBtn = document.getElementById('exportDbBtn');
    const importFile = document.getElementById('importFile');
    const processBulkBtn = document.getElementById('processBulkBtn');
    const bulkTitles = document.getElementById('bulkTitles');
    const bulkLinks = document.getElementById('bulkLinks');
    const manageDbBtn = document.getElementById('manageDbBtn');
    const manageDbContainer = document.getElementById('manageDbContainer');
    const dbList = document.getElementById('dbList');
    const dbCount = document.getElementById('dbCount');
    const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
    const closeDbBtn = document.getElementById('closeDbBtn');
    
    let items = [];

    processBulkBtn.addEventListener('click', () => {
        const titles = bulkTitles.value.split('\n').map(t => t.trim()).filter(t => t);
        const links = bulkLinks.value.split('\n').map(l => l.trim()).filter(l => l);

        if (titles.length === 0 || links.length === 0) {
            alert('Errore: Inserire almeno un titolo e un link.');
            return;
        }
        if (titles.length !== links.length) {
            alert(`Errore: Il numero di titoli (${titles.length}) non corrisponde al numero di link (${links.length}).`);
            return;
        }
        const newItems = titles.map((title, index) => ({ title, link: links[index] }));
        items = items.concat(newItems);
        alert(`${newItems.length} elementi aggiunti! Totale: ${items.length}`);
        bulkTitles.value = '';
        bulkLinks.value = '';
    });

    manageDbBtn.addEventListener('click', () => {
        populateDbManager();
        manageDbContainer.classList.remove('hidden');
    });

    closeDbBtn.addEventListener('click', () => {
        manageDbContainer.classList.add('hidden');
    });

    deleteSelectedBtn.addEventListener('click', () => {
        const checkboxes = dbList.querySelectorAll('input[type="checkbox"]:checked');
        if (checkboxes.length === 0) {
            alert('Nessuna voce selezionata.');
            return;
        }
        if (!confirm(`Eliminare ${checkboxes.length} elementi?`)) return;
        
        const indicesToDelete = Array.from(checkboxes).map(cb => parseInt(cb.value)).sort((a, b) => b - a);
        indicesToDelete.forEach(index => items.splice(index, 1));
        
        alert(`${indicesToDelete.length} elementi eliminati.`);
        populateDbManager();
    });

    function populateDbManager() {
        dbList.innerHTML = '';
        dbCount.textContent = items.length;
        if (items.length === 0) {
            dbList.innerHTML = '<p>Il database è vuoto.</p>';
            return;
        }
        items.forEach((item, index) => {
            const div = document.createElement('div');
            div.className = 'db-item';
            div.innerHTML = `
                <input type="checkbox" id="item-${index}" value="${index}">
                <label for="item-${index}">${item.title}</label>
                <small>${item.link}</small>
            `;
            dbList.appendChild(div);
        });
    }
    
    exportAndCopyBtn.addEventListener('click', () => {
        if (items.length === 0) {
            alert('La lista è vuota!');
            return;
        }
        const template = formatTemplateInput.value;
        const sortedItems = [...items].sort((a, b) => a.title.localeCompare(b.title));
        const markdownLines = sortedItems.map((item, index) => {
            return template.replace(/{number}/g, index + 1)
                            .replace(/{title}/g, item.title)
                            .replace(/{link}/g, item.link);
        });
        const finalHtml = markdownLines.map(line => marked.parse(line)).join('');
        previewBox.innerHTML = finalHtml;
        previewContainer.classList.remove('hidden');
        copyHtmlToClipboard(finalHtml);
    });
    
    function copyHtmlToClipboard(html) {
        if (navigator.clipboard && navigator.clipboard.write) {
            const blob = new Blob([html], { type: 'text/html' });
            const plainTextBlob = new Blob([previewBox.innerText], { type: 'text/plain' });
            const data = new ClipboardItem({ 'text/html': blob, 'text/plain': plainTextBlob });
            navigator.clipboard.write([data]).then(() => {
                alert('Risultato copiato negli appunti!');
            }).catch(err => {
                console.error("Errore con l'API Clipboard:", err);
                fallbackCopy(previewBox.innerText);
            });
        } else {
            fallbackCopy(previewBox.innerText);
        }
    }

    function fallbackCopy(text) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            alert('Risultato copiato negli appunti! (con metodo di fallback)');
        } catch (err) {
            alert('Impossibile copiare automaticamente. Seleziona e copia il testo dall\'anteprima.');
        }
        document.body.removeChild(textArea);
    }

    exportDbBtn.addEventListener('click', () => {
        if (items.length === 0) { alert('Non ci sono dati da esportare!'); return; }
        const dataToSave = { format: formatTemplateInput.value, items };
        const dataStr = JSON.stringify(dataToSave, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'database-bot.json';
        link.click();
        URL.revokeObjectURL(url);
    });

    importFile.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const importedData = JSON.parse(event.target.result);
                if (importedData && importedData.items && typeof importedData.format === 'string') {
                    items = importedData.items;
                    formatTemplateInput.value = importedData.format;
                } else if (Array.isArray(importedData)) {
                    items = importedData;
                } else { throw new Error('Formato non valido'); }
                alert(`Database importato! Caricati ${items.length} elementi.`);
            } catch (error) {
                alert('Errore: Il file non è un database valido o è corrotto.');
            }
        };
        reader.readAsText(file);
        importFile.value = '';
    });
});