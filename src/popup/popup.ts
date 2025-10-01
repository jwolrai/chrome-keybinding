(async () => {
    try{
        const globalKey: setting = "global";
        const nav = document.getElementById("main-nav");
        const input = nav.getElementsByTagName("input")[0];
        
        const globalSettings = await chrome.storage.local.get([globalKey]);
        input.checked = globalSettings.global.isEnable

        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        const clickHandler = async (e:Event) => {
            const data = (e.target as HTMLElement).dataset.kb;
            await chrome.tabs.sendMessage(tab.id, {type: data});
        }
        const changeHandler = async (e:Event) => {
            const isChecked = (e.target as HTMLInputElement).checked;
            const globalSetting:global = {isEnable: isChecked};
            await chrome.storage.local.set({ [globalKey]: globalSetting });

            const tabs = await chrome.tabs.query({});
            tabs.forEach(async (tab) => {
                if(tab.url && !tab.url.startsWith("chrome://")) {
                    await chrome.tabs.sendMessage(tab.id, {type: "state", state: isChecked});
                }
            });
        }
        
        for(const child  of nav.children) {
            const data = (child as HTMLElement).dataset.kb;
            if(data=== "enable-disable-kb") {
                const input = child.getElementsByTagName("input")[0];
                input.addEventListener("change",changeHandler);
                continue;
            }
            child.addEventListener("click",clickHandler);
        }
    } catch(e) {
        console.log("Error found in popup");
        console.log(e);
    }
})();
