// Popup JavaScript
document.addEventListener('DOMContentLoaded', function() {
    const statusText = document.getElementById('status-text');
    const pageInfo = document.getElementById('page-info');
    const refreshBtn = document.getElementById('refresh-btn');
    const testBtn = document.getElementById('test-btn');

    // Mevcut sekme bilgilerini al
    chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
        const currentTab = tabs[0];
        
        if (currentTab.url.includes('search.google.com')) {
            statusText.textContent = '✅ Search Console sayfasında';
            pageInfo.textContent = 'Eklenti aktif ve çalışıyor';
            
            // Sayfa bilgilerini güncelle
            chrome.scripting.executeScript({
                target: {tabId: currentTab.id},
                function: getPageInfo
            }, (results) => {
                if (results && results[0]) {
                    const pageInfo = results[0].result;
                    document.getElementById('page-info').textContent = pageInfo;
                }
            });
        } else {
            statusText.textContent = '❌ Search Console sayfasında değil';
            pageInfo.textContent = 'Lütfen Google Search Console\'a gidin';
        }
    });

    // Yenile butonu
    refreshBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.tabs.reload(tabs[0].id);
            window.close();
        });
    });

    // Test butonu
    testBtn.addEventListener('click', function() {
        chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
            chrome.scripting.executeScript({
                target: {tabId: tabs[0].id},
                function: testHelper
            }, (results) => {
                if (results && results[0]) {
                    alert('Test tamamlandı! Console\'da sonuçları görebilirsiniz.');
                }
            });
        });
    });
});

// Sayfa bilgilerini al
function getPageInfo() {
    return `Sayfa: ${document.title}\nURL: ${window.location.href}`;
}

// Helper'ı test et
function testHelper() {
    console.log('🧪 Search Console Helper test ediliyor...');
    
    // Test verisi oluştur
    const testElement = document.createElement('div');
    testElement.innerHTML = `
        <div class="test-metric">
            <span>Gösterimler: 1000</span>
            <span>1500</span>
        </div>
    `;
    testElement.style.position = 'fixed';
    testElement.style.top = '10px';
    testElement.style.right = '10px';
    testElement.style.background = 'white';
    testElement.style.padding = '10px';
    testElement.style.border = '1px solid #ccc';
    testElement.style.zIndex = '9999';
    
    document.body.appendChild(testElement);
    
    // 3 saniye sonra kaldır
    setTimeout(() => {
        if (testElement.parentNode) {
            testElement.parentNode.removeChild(testElement);
        }
    }, 3000);
    
    return 'Test tamamlandı';
} 