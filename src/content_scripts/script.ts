import KB from './KB';

const kb = await KB.create();

chrome.runtime.onMessage.addListener( async (request, sender, sendResponse) => {

    if(kb.lastOption === request.type){
        kb.getExitBtn()?.click();
        return;
    }
    kb.getExitBtn()?.click();
 
    switch(request.type) {
        case "create":
            await kb.handleCreateKb(request.type);
            break;
        case "show":
            await kb.handleShowKbInPage(request.type);
            break;
        // case "settings":
        //     await kb.handleSettings(request.type);
        //     break;
        case "state":
            kb.setIsExtensionEnable = request.state;
        break;
    }

});
