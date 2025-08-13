// Search Console Karşılaştırma Asistanı
class SearchConsoleHelper {
  constructor() {
    this.init();
  }

  init() {
    console.log('🔍 Search Console Helper başlatılıyor...');
    
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => {
        this.startProcessing();
      });
    } else {
      this.startProcessing();
    }
    
    this.observePageChanges();
  }

  startProcessing() {
    console.log('🚀 İşlem başlatılıyor...');
    
    setTimeout(() => {
      this.processComparisonData();
    }, 1000);
    
    setInterval(() => {
      this.processComparisonData();
    }, 5000);
  }

  observePageChanges() {
    console.log('👀 DOM değişiklikleri izleniyor...');
    
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;
      
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          shouldProcess = true;
        }
      });
      
      if (shouldProcess) {
        setTimeout(() => {
          this.processComparisonData();
        }, 600);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  processComparisonData() {
    console.log('📊 Karşılaştırma verileri işleniyor...');

    // 0) Üst özet kartlarını işle
    this.processSummaryCards();

    // 1) Tablo tabanlı işleme
    const processedViaTable = this.processTables();
    if (processedViaTable) return;

    // 2) Yedek genel tarama
    const comparisonElements = this.findImpressionsAndClicksData();
    console.log(`🔍 ${comparisonElements.length} gösterim/tıklama elementi bulundu (yedek tarama)`);
    
    comparisonElements.forEach((element, index) => {
      if (!element.dataset.processed) {
        console.log(`📈 Element ${index + 1} işleniyor (yedek):`, element);
        this.calculateAndDisplayPercentage(element);
        element.dataset.processed = 'true';
      }
    });
  }

  // --- ÖZET KARTLAR ---
  processSummaryCards() {
    try {
      const titleMatchers = [
        /(toplam\s*tıklama\s*sayısı|total\s*clicks?)/i,
        /(toplam\s*gösterim\s*sayısı|total\s*impressions?)/i
      ];

      const leafs = Array.from(document.querySelectorAll('*')).filter(el => {
        if (el.children.length > 0) return false;
        const tx = (el.textContent || '').trim();
        if (!tx) return false;
        return titleMatchers.some(r => r.test(tx));
      });

      leafs.forEach(titleEl => {
        const card = this.findSummaryCardContainer(titleEl);
        if (!card || card.dataset.scSummaryProcessed === 'true') return;

        const current = this.findNumberNearLabel(card, /(son\s*28\s*gün|last\s*28\s*days)/i);
        const previous = this.findNumberNearLabel(card, /(önceki\s*28\s*gün|previous\s*28\s*days)/i);

        if (current === null || previous === null) return;

        let pct;
        if (previous === 0) {
          pct = current === 0 ? 0 : Infinity;
        } else {
          pct = ((current - previous) / previous) * 100;
        }

        const badge = this.createChangeElement(this.formatPercentageChange(pct), pct);
        badge.classList.add('summary');
        badge.setAttribute('data-summary', 'true');

        this.insertSummaryBadge(card, badge);
        card.dataset.scSummaryProcessed = 'true';
        console.log('✅ Özet karta yüzde eklendi:', badge.textContent, card);
      });
    } catch (e) {
      console.log('❌ Özet kart işleme hatası:', e);
    }
  }

  findSummaryCardContainer(el) {
    let cur = el;
    let depth = 0;
    const maxDepth = 8;
    while (cur && depth < maxDepth) {
      const text = (cur.textContent || '').toLowerCase();
      if (text.includes('son 28 gün') && (text.includes('önceki 28 gün') || text.includes('önceki'))) {
        return cur;
      }
      cur = cur.parentElement;
      depth++;
    }
    return null;
  }

  findNumberNearLabel(card, labelRegex) {
    // Önce doğrudan label içeren elementleri ara
    const all = card.querySelectorAll('*');
    for (const node of all) {
      const t = (node.textContent || '').trim();
      if (!t) continue;
      if (labelRegex.test(t.toLowerCase())) {
        // 1) Aynı satır/önden gelen kardeşte sayı var mı?
        const prevEl = node.previousElementSibling;
        const prevNum = prevEl ? this.extractMetricNumber(prevEl.textContent) : null;
        if (prevNum !== null) return prevNum;

        // 2) Parent'ın önceki kardeşinde
        const parentPrev = node.parentElement?.previousElementSibling;
        const parentPrevNum = parentPrev ? this.extractMetricNumber(parentPrev.textContent) : null;
        if (parentPrevNum !== null) return parentPrevNum;

        // 3) Yakın çevredeki önceki 5 kardeş içinde ara
        let sib = node.previousElementSibling;
        let hops = 0;
        while (sib && hops < 5) {
          const n = this.extractMetricNumber(sib.textContent);
          if (n !== null) return n;
          sib = sib.previousElementSibling;
          hops++;
        }

        // 4) TreeWalker ile, label text node'unun öncesindeki 10 text node içinde ara
        const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT, null);
        const texts = [];
        let n;
        while ((n = walker.nextNode())) texts.push(n);
        const idx = texts.findIndex(x => x.parentElement === node || x === node);
        if (idx > -1) {
          for (let i = idx - 1; i >= 0 && i >= idx - 10; i--) {
            const num = this.extractMetricNumber(texts[i].textContent);
            if (num !== null) return num;
          }
        }
      }
    }
    return null;
  }

  extractMetricNumber(text) {
    if (!text) return null;
    // Türkçe/İngilizce formatlar ve kısaltmalar: B(bin/K), Mn/M, Mr/Bn
    let s = text.toString().trim().replace(/\s+/g, '');
    // Bin/Milyon/Bilyon suffix yakala
    const match = s.match(/([+-]?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?|[+-]?\d+(?:[.,]\d+)?)([A-Za-zçğıöşİÇĞÖŞ]+)?$/);
    if (!match) return null;
    let numStr = match[1] || '';
    let suffix = (match[2] || '').toLowerCase();

    // Sayıyı normalize et (TR ondalık virgülünü noktaya çevir, binlik ayraçları kaldır)
    numStr = numStr.replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,/g, '.');
    let num = parseFloat(numStr);
    if (isNaN(num)) return null;

    // Suffix yorumla
    if (/(k|bin|b$)/.test(suffix)) num *= 1_000;           // K, bin, B (bin)
    else if (/(mn|m$)/.test(suffix)) num *= 1_000_000;     // Mn, M
    else if (/(bn|mr|g$)/.test(suffix)) num *= 1_000_000_000; // Bn, Mr, G(billion)

    return num;
  }

  insertSummaryBadge(card, badge) {
    // Kartı göreli konuma al ve rozeti sağ üstte göster
    if (!card.classList.contains('sc-summary-card')) {
      card.classList.add('sc-summary-card');
    }
    if (!card.querySelector('.sc-percentage-change.summary')) {
      card.appendChild(badge);
    }
  }

  // --- TABLO ODAKLI İŞLEME (başlıklara göre güvenli) ---
  processTables() {
    try {
      const grids = document.querySelectorAll('[role="grid"], [role="table"], table');
      let anyInserted = false;

      grids.forEach((grid) => {
        const indices = this.getHeaderIndices(grid);
        if (!indices) return; // bu tablo uygun değil

        const rows = grid.querySelectorAll('[role="rowgroup"] [role="row"], tbody tr, [role="row"]');
        rows.forEach((row) => {
          const isHeader = row.querySelector('[role="columnheader"], th');
          if (isHeader) return;

          const cells = Array.from(row.querySelectorAll('[role="gridcell"], td, [role="cell"], div[role="columnheader"]'));
          if (cells.length === 0) return;

          // Tıklamalar
          const clicksPrevCell = cells[indices.clicksPrevIndex];
          const clicksDiffCell = cells[indices.clicksDiffIndex];
          if (clicksPrevCell && clicksDiffCell) {
            const prev = this.extractFirstNumber(clicksPrevCell.textContent);
            const diff = this.extractFirstNumber(clicksDiffCell.textContent);
            if (this.isFiniteNumber(prev) && this.isFiniteNumber(diff)) {
              let pct = null;
              if (prev === 0) {
                pct = diff === 0 ? 0 : Number.POSITIVE_INFINITY;
              } else {
                pct = (diff / prev) * 100;
              }
              if (!clicksDiffCell.querySelector('.sc-percentage-change')) {
                const el = this.createChangeElement(this.formatPercentageChange(pct), pct);
                el.setAttribute('data-difference', 'true');
                this.insertChangeElement(clicksDiffCell, el);
                anyInserted = true;
              }
            }
          }

          // Gösterimler
          const imprPrevCell = cells[indices.imprPrevIndex];
          const imprDiffCell = cells[indices.imprDiffIndex];
          if (imprPrevCell && imprDiffCell) {
            const prev = this.extractFirstNumber(imprPrevCell.textContent);
            const diff = this.extractFirstNumber(imprDiffCell.textContent);
            if (this.isFiniteNumber(prev) && this.isFiniteNumber(diff)) {
              let pct = null;
              if (prev === 0) {
                pct = diff === 0 ? 0 : Number.POSITIVE_INFINITY;
              } else {
                pct = (diff / prev) * 100;
              }
              if (!imprDiffCell.querySelector('.sc-percentage-change')) {
                const el = this.createChangeElement(this.formatPercentageChange(pct), pct);
                el.setAttribute('data-difference', 'true');
                this.insertChangeElement(imprDiffCell, el);
                anyInserted = true;
              }
            }
          }
        });
      });

      return anyInserted;
    } catch (err) {
      console.log('❌ Tablo işleme hatası:', err);
      return false;
    }
  }

  getHeaderIndices(grid) {
    const headerCells = grid.querySelectorAll('[role="columnheader"], thead th');
    if (!headerCells || headerCells.length === 0) return null;

    const headers = Array.from(headerCells).map((h) => this.normalizeHeaderText(h.textContent));

    const findIndex = (includesList) => {
      return headers.findIndex((txt) => includesList.every((inc) => txt.includes(inc)));
    };

    const clicksPrevIndex = findIndex(['tıklama', 'önceki']) !== -1
      ? findIndex(['tıklama', 'önceki'])
      : findIndex(['click', 'previous']);

    const clicksDiffIndex = findIndex(['tıklama', 'fark']) !== -1
      ? findIndex(['tıklama', 'fark'])
      : findIndex(['click', 'difference']);

    const imprPrevIndex = findIndex(['gösterim', 'önceki']) !== -1
      ? findIndex(['gösterim', 'önceki'])
      : findIndex(['impression', 'previous']);

    const imprDiffIndex = findIndex(['gösterim', 'fark']) !== -1
      ? findIndex(['gösterim', 'fark'])
      : findIndex(['impression', 'difference']);

    if ([clicksPrevIndex, clicksDiffIndex, imprPrevIndex, imprDiffIndex].some((i) => i === -1)) {
      return null;
    }

    return { clicksPrevIndex, clicksDiffIndex, imprPrevIndex, imprDiffIndex };
  }

  normalizeHeaderText(text) {
    return (text || '')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .replace(/[\n\r\t]+/g, ' ')
      .trim();
  }

  extractFirstNumber(text) {
    if (!text) return null;
    const match = text.replace(/\s+/g, ' ').match(/[+-]?\d{1,3}(?:[.,]\d{3})*(?:[.,]\d+)?|[+-]?\d+(?:[.,]\d+)?/);
    if (!match) return null;
    const normalized = match[0].replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,/g, '.');
    const num = parseFloat(normalized);
    return isNaN(num) ? null : num;
  }

  isFiniteNumber(n) {
    return typeof n === 'number' && isFinite(n);
  }

  // --- YEDEK GENEL TARAMA ---
  findImpressionsAndClicksData() {
    const selectors = [
      '[data-testid*="comparison"]',
      '[data-testid*="metric"]',
      '[data-testid*="row"]',
      '[role="row"]',
      'tr[data-testid]',
      'div[data-testid]',
      'tr',
      'div[class*="row"]',
      'div[class*="metric"]'
    ];

    let elements = [];
    
    selectors.forEach(selector => {
      try {
        const found = document.querySelectorAll(selector);
        if (found.length > 0) {
          elements = elements.concat(Array.from(found));
        }
      } catch (error) {
        // yoksay
      }
    });

    elements = elements.filter(element => this.containsImpressionsOrClicks(element));
    elements = [...new Set(elements)];
    
    return elements;
  }

  containsImpressionsOrClicks(element) {
    const text = (element.textContent || '').toLowerCase();
    const keywords = [
      'gösterim', 'gösterimler', 'impression', 'impressions',
      'tıklama', 'tıklamalar', 'click', 'clicks',
      'fark', 'difference', 'değişim'
    ];
    return keywords.some(keyword => text.includes(keyword));
  }

  calculateAndDisplayPercentage(element) {
    try {
      const numbers = this.extractNumbers(element);
      if (numbers.length >= 2) {
        const [current, previous] = numbers.slice(-2);
        const percentageChange = this.calculatePercentageChange(previous, current);
        if (percentageChange !== null) {
          this.displayPercentageChange(element, percentageChange);
        }
      }
    } catch (error) {
      console.log('❌ Yüzde hesaplama hatası:', error);
    }
  }

  extractNumbers(element) {
    const text = element.textContent || '';
    const numbers = text.match(/[\d.,+-]+/g) || [];
    return numbers
      .map(num => {
        const normalized = num.replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,/g, '.');
        return parseFloat(normalized);
      })
      .filter(num => !isNaN(num) && isFinite(num))
      .slice(-2);
  }

  calculatePercentageChange(previous, current) {
    if (previous === 0) {
      const diff = current - previous;
      return diff === 0 ? 0 : Infinity;
    }
    const change = ((current - previous) / previous) * 100;
    return Math.round(change * 100) / 100;
  }

  displayPercentageChange(element, percentage) {
    const changeText = this.formatPercentageChange(percentage);
    const changeElement = this.createChangeElement(changeText, percentage);
    this.insertChangeElement(element, changeElement);
  }

  formatPercentageChange(percentage) {
    if (percentage === Infinity) return '+∞%';
    if (percentage === -Infinity) return '-∞%';
    const sign = percentage > 0 ? '+' : '';
    return `${sign}${Math.round(percentage * 10) / 10}%`;
  }

  createChangeElement(text, percentage) {
    const changeElement = document.createElement('span');
    changeElement.className = 'sc-percentage-change';
    changeElement.setAttribute('data-difference', 'true');
    
    let displayText = text;
    let isLarge = false;
    let tooltipText = text;

    if (percentage === Infinity || percentage === -Infinity) {
      tooltipText = 'Önceki dönem 0 olduğu için yüzde değişim teorik olarak sonsuz';
      displayText = percentage === Infinity ? '+∞%' : '-∞%';
    } else {
      if (Math.abs(percentage) >= 1000000) {
        if (Math.abs(percentage) >= 1000000000) {
          displayText = `${percentage > 0 ? '+' : ''}${(percentage / 1000000000).toFixed(1)}B%`;
          tooltipText = `${text} (${(percentage / 1000000000).toFixed(2)} milyar)`;
        } else {
          displayText = `${percentage > 0 ? '+' : ''}${(percentage / 1000000).toFixed(1)}M%`;
          tooltipText = `${text} (${(percentage / 1000000).toFixed(2)} milyon)`;
        }
        isLarge = true;
      } else if (Math.abs(percentage) >= 1000) {
        displayText = `${percentage > 0 ? '+' : ''}${(percentage / 1000).toFixed(1)}K%`;
        tooltipText = `${text} (${(percentage / 1000).toFixed(2)} bin)`;
        isLarge = true;
      }
    }
    
    changeElement.textContent = displayText;
    changeElement.title = tooltipText;
    
    if (isLarge) {
      changeElement.setAttribute('data-tooltip', tooltipText);
      changeElement.setAttribute('data-large', 'true');
    }
    
    if (percentage > 0) {
      changeElement.classList.add('positive');
    } else if (percentage < 0) {
      changeElement.classList.add('negative');
    }
    
    return changeElement;
  }

  insertChangeElement(targetElement, changeElement) {
    if (!targetElement.querySelector('.sc-percentage-change')) {
      targetElement.appendChild(changeElement);
      console.log('✅ Yüzde değişim eklendi:', changeElement.textContent);
    }
  }
}

// Eklenti başlat
console.log('🚀 Search Console Karşılaştırma Asistanı yükleniyor...');
console.log('📍 Sayfa URL:', window.location.href);
console.log('🔍 Sayfa başlığı:', document.title);

window.addEventListener('load', () => {
  console.log('🌐 Sayfa tamamen yüklendi, helper başlatılıyor...');
  new SearchConsoleHelper();
});

if (document.readyState === 'complete') {
  console.log('⚡ Sayfa zaten yüklenmiş, hemen başlatılıyor...');
  new SearchConsoleHelper();
} 