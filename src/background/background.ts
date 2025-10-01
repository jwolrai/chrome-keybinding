chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        const golobalSetting: global = {
            isEnable: false,
        }
        chrome.storage.local.set({ "global": golobalSetting }).then(() => {
            console.log("KB: global setting is set");
        });
    }
});