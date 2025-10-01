import HP from "./Helper";

type constructorType = {
    kbValue: kbValue;
    isEnable: boolean;
}

type action = "add" | "remove" | "get" ;

type extensionState = {
    lastOption: string | null;
    isExtensionEnable: boolean;
    isKbInPage: boolean;
    isIframeLoaded: boolean;
}


class KB {
    private body = document.body;
    private static readonly originUrl = window.location.origin;

    private kbValues: kbValue;
    private iframeSet:Set<HTMLIFrameElement> = new Set();
    private thisKbHandler: keyboardEventHandler;
    private thisBodyClickEventHandler: mouseEventHandler;
    private extensionState: extensionState = {
        lastOption: null,
        isExtensionEnable: false,
        isKbInPage: false,
        isIframeLoaded: false,
    };

    private readonly exitBtnId = "exit-btn-kd";

    constructor(data: constructorType) {
      this.kbValues = data.kbValue;
      this.thisKbHandler = this.kbHandler.bind(this);
      this.thisBodyClickEventHandler = this.bodyClickEventHandler.bind(this);
      
      this.setIsExtensionEnable = data.isEnable;
      this.iframeLoadingTImeCount();

    }

    static async create(): Promise<KB> {
        const globalKey: setting = "global";        
        const globalSettings = await chrome.storage.local.get([globalKey]);
        const kbData = await chrome.storage.local.get([KB.originUrl]);
        return new KB({
            kbValue: kbData[KB.originUrl] ?? {},
            isEnable: globalSettings.global.isEnable
        });
    }

    set setIsExtensionEnable(value: boolean) {
        this.extensionState.isExtensionEnable = value;
        this.pageKb(value ? "add" : "remove");
    }

    get lastOption():string {
        return this.extensionState.lastOption;
    }

    private kbHandler(e: KeyboardEvent): void {
        const target = e.target as Element;
        const tagName = target.tagName.toLowerCase();
        if (tagName === "input" || tagName === "textarea") return;

        e.preventDefault();
        e.stopPropagation();

        const nodes = HP.getAllNode(this.kbValues, this.body);
        const matchingNode = nodes.find(node => node.key === e.key);

        if (matchingNode) {
            matchingNode.node.click();
        }
    }

    private pageKb(action:action): void {
        
        if (action === "add" && !Object.keys(this.kbValues).length) return;

        const eventMethod = (action === "add") ? "addEventListener" : "removeEventListener";
        this.body[eventMethod]("keydown", this.thisKbHandler, true);

        this.extensionState.isKbInPage = action === "add";
        
        if (this.extensionState.isIframeLoaded) {
            this.iframeKb(action);
        }  
    }

    private iframeLoadingTImeCount(count: number = 0): void {
        if(this.extensionState.isIframeLoaded) {// this function only run once after page load
            return;
        }
        const increment = 1;
        
        if(Object.keys(this.kbValues).length > 0 && this.extensionState.isExtensionEnable) {
            this.countdown("add", count);
            if(count >= increment * 10) {
                this.extensionState.isIframeLoaded = true;
                this.iframeKb("add");
                this.countdown("remove");
                return;
            }
        }
        
        
        setTimeout(this.iframeLoadingTImeCount.bind(this, count + increment), increment * 1000);
    }

    private iframeKb(action:action): void {

        for (const iframe of (action === 'remove' ? this.iframeSet :  document.getElementsByTagName("iframe"))) {
            const iframeDoc = HP.isIframeReady(iframe);

            if (!iframeDoc) continue;
            switch (action) {
                case 'remove':
                    iframeDoc.removeEventListener("keydown", this.thisKbHandler);
                    break;

                case 'add':
                    if (!this.iframeSet.has(iframe)) {
                        this.iframeSet.add(iframe);
                        iframeDoc.addEventListener("keydown", this.thisKbHandler);
                    }
                    break;
            }
        }

        if (action === 'remove') {
            this.iframeSet.clear();
        }
    } 

    private kbElementCover(action:action, data?: nodeData): HTMLDivElement | null {
        const className = "kb-element-area";
        const relativePosClassName = "kb-pos-rel";

        if (action === "remove") {
            document.querySelectorAll(`.${className}`).forEach((ele) => {
                const parent = ele.parentNode as HTMLElement | null;
                parent?.classList.remove(relativePosClassName);
                ele.remove();
            });
            return null;
        }

        if (action === "add" && data) {
            const parent = data.node.parentNode as HTMLElement | null;
            if (!parent) return null;

            const style = window.getComputedStyle(parent);
            if (style.position === "static") {
                parent.classList.add(relativePosClassName);
            }

            const div = document.createElement("div");
            div.classList.add(className);

            Object.assign(div.style, {
                width: `${data.offset.width}px`,
                height: `${data.offset.height}px`,
                position: "absolute",
                left: `${data.offset.left}px`,
                top: `${data.offset.top}px`,
                zIndex: "1000000"
            });
            data.node.parentNode.appendChild(div);

            return div;
        }
        return null;  
    }

    private countdown(action:action, num?: number) {
        const id = "cnt-down-kb";

        let ele = document.getElementById(id);
        if(action === "remove") {
            ele.remove();
            return;
        }
        else if(action === "add" && num) {
            if(ele) {
                const span = ele.getElementsByTagName("span");
                span[0].innerHTML = num.toString(); 
                return;
            }
            ele = document.createElement("div");
            ele.id = id;
            ele.innerHTML = `<span>${num}<span>`;

            this.body.append(ele);
        }

        
    }

    private createKbObj(path: string, val: string, action?: action): Record<string, kbValue> {
        
        const existKey = Object.keys(this.kbValues).find(key => this.kbValues[key] === val);

        if (existKey) {
            delete this.kbValues[existKey];
        }
        if (action==="add") {
            this.kbValues[path] = val;
        }
        return { [KB.originUrl]: this.kbValues };
    }

    private kbForm(action:action, data?: nodeData): HTMLElement  | null{
        const id = "kb-id-form";
        const kbForm = document.getElementById(id);

        if(action === "remove") {
            if(kbForm) kbForm.remove();             
            return;
        }

        if(action === "add" && data) {
            if(kbForm) return; // only one form can exist
            const parentDiv = document.createElement("div");
            parentDiv.id = id;

            const form = document.createElement("form");

            const label = document.createElement("label");
            label.textContent = "Type key to bind: ";

            const inputValue = this.kbValues[data.path.toString()] || '';
            const input = Object.assign(document.createElement("input"), {
                autocomplete: "off",
                required: true,
                minLength: 1,
                maxLength: 1,
                value: inputValue
            });

            const span = document.createElement("span");

            const btnSave = HP.createButton({text: "Save",type: "submit"});
            btnSave.classList.add("pri-btn");
        
            const btnCancel = HP.createButton({text: "Cancel",type: "button", callback:(e) => { 
                parentDiv.remove();
                this.kbElementCover("remove");
                this.body.classList.remove("kb-body-hidden"); 
            }});
            btnCancel.classList.add("sec-btn");

            const buttonContainer = document.createElement("div");
            buttonContainer.append(btnCancel, btnSave);

            form.append(label, input, buttonContainer, span);
            form.addEventListener("submit", async (e) => {
                e.preventDefault();
                btnSave.disabled = true;
                btnSave.innerHTML = `<img src="${chrome.runtime.getURL("./images/loading.gif")}"/><span>...</span>`;
                
                const obj = this.createKbObj(data.path.toString(), input.value, "add");
                console.log(obj);

                await chrome.storage.local.set(obj);
                span.textContent = "Successfully created";
        
                setTimeout(() => {
                    span.textContent = "";
                    btnSave.disabled = false;
                    btnSave.innerHTML = 'Save';
                }, 500);
        
                if (!this.extensionState.isKbInPage) {
                    this.pageKb("add");
                }
            });

            parentDiv.append(form);
            return parentDiv;
        }
        return null;
    }
    
    
    private handleSelectedElementForKb(action: action, data?: nodeData): void {
        const className = "kb-body-hidden";
        
        this.body.classList.remove(className);
        this.kbElementCover("remove");
        this.kbForm("remove");
           
        if(action === "remove") return;

        if(action === "add" && data) {
            this.body.classList.add(className);
            this.kbElementCover("add", data).classList.add("kb-hl");

            const kbForm = this.kbForm("add", data);
            this.body.appendChild(kbForm);
            (kbForm.children[0].children[1] as HTMLElement).focus();
            const {top, left} = HP.getScreenPos(data.node, kbForm);
            kbForm.style.top = `${top}px`;
            kbForm.style.left = `${left}px`;
        }
    }

    

    public getExitBtn(): HTMLElement | null {
        return document.getElementById(this.exitBtnId);
    }

    private bodyClickEventHandler(e: Event) {
        let node: Node | null = e.target as Node;

        //ignore exit button event
        if(node && node instanceof Element && node.id === this.exitBtnId) return;
        // ignore keybining form event
        if(node.parentNode.parentNode.parentNode 
            && node.parentNode.parentNode.parentNode instanceof Element 
            && node.parentNode.parentNode.parentNode.id === "kb-id-form") return;

        e.preventDefault();
        e.stopPropagation();
     
        while (node && node instanceof Element && node.tagName.toLowerCase() !== "body") {
            
            if(node.tagName.toLowerCase() === "button" || node.tagName.toLowerCase() === "a") {
                this.handleSelectedElementForKb("add", {
                    offset: HP.getElementOffset(node), 
                    path: HP.getElementPath(node).toString(), 
                    node: node as HTMLElement
                });
                break;
            }
            node =  node.parentNode;
        }
    }

    /** create keybinding */
    public async handleCreateKb(option:string):Promise<void> {
        this.extensionState.lastOption = option;
        this.body.classList.add("kb-body");
        this.body.addEventListener("click",this.thisBodyClickEventHandler, true);
        const exitBtn = await HP.createExitBtn(this.body, "Exit Keybinding",(e) => {
            this.body.classList.remove("kb-body");
            this.body.removeEventListener("click",this.thisBodyClickEventHandler, true);
            this.handleSelectedElementForKb("remove");
            this.extensionState.lastOption = null;
            
        });
    }

    /**show keybining */

    public async handleShowKbInPage(option:string): Promise<void> {
        this.extensionState.lastOption = option;
        const nodes:nodeData[] = HP.getAllNode(this.kbValues, this.body);
        const screen = document.createElement("div");
        screen.classList.add("kb-scren"); 
        
        this.body.appendChild(screen);  
        //adding exit button
        const exitBtn = await HP.createExitBtn(screen, "Exit Keybinding", (e) => {
            screen.remove();
            this.kbElementCover("remove");
            this.extensionState.lastOption = null;
        });

        if(nodes.length === 0) {
            screen.insertAdjacentHTML('beforeend', `<div class="kb-nokb"><p>There is no keybinding found for this page</p><div>`);
            return;
        }  
        const parentDiv = document.createElement("div");
        parentDiv.id = "kb-list";
        const header = document.createElement("div");
        header.innerHTML = `<h6>List of Keybinding</h6>`;

        parentDiv.append(header);

        const mainChild = document.createElement("div");

        const covers:Record<string,HTMLElement | string>[] = [];
        nodes.forEach((node, index) => {
            const cover = this.kbElementCover("add", node);
            cover.id = `kb-cover-random-id-${index}`;
            const itemElement = this.createKeybindingItem(node, cover.id);
            mainChild.append(itemElement.container);
            covers.push({
                cover,
                a: itemElement.a,
                i: itemElement.i,
                key: node.key,
                path: node.path
            });
        });
        parentDiv.append(mainChild);
        screen.append(parentDiv);

        // Add event listeners to elements
        this.addListenersToShowKB(covers, parentDiv);

        // Set the first item position
        this.setInitialPosition(covers[0], parentDiv);
        
    }
    private createKeybindingItem(node: nodeData, coverId: string): { container: HTMLElement, a: HTMLElement, i: HTMLElement} {
        const container = document.createElement("div");
       
        const a = Object.assign(document.createElement("a"), {href: `#${coverId}`});
        const cd = document.createElement("div");
        cd.classList.add("radio-wrapper");

        const label = document.createElement("label");
        label.textContent = `[ ${node.key} ]`;
    
        const closeIcon = document.createElement("i");
        closeIcon.innerHTML = `<span>&times;</span>`;
        closeIcon.classList.add("kb-close");
    
        a.append(cd, label);
        container.append(a, closeIcon);
    
        return { container, a, i: closeIcon};
    }

    private addListenersToShowKB(covers: Record<string, HTMLElement | string>[], parentDiv: HTMLElement): void {
        covers.forEach( async ({ cover, a, i, key, path }) => {
        
            if(a instanceof HTMLElement && cover instanceof HTMLElement) {
                a.addEventListener("click", (e) => { 
                    const node = e.currentTarget as HTMLInputElement;
                    const ele = document.querySelector(".kb-input-div");
                    if (ele) {
                        ele.classList.remove("kb-input-div");
                    }
                    node.children[0].classList.add("kb-input-div");
                    this.highlightCover(cover, parentDiv);
                }, true);
            }
            if(i instanceof HTMLElement) {
                i.addEventListener("click", async (e) => {
                    console.log("before: ", this.kbValues)
                    const obj = this.createKbObj(path.toString(), key.toString(), "remove");
                    
                    await chrome.storage.local.set(obj);
                    const parent = i.parentElement.parentElement;
                    i.parentElement.remove();
                    console.log(parent.childElementCount)
                    
                    if(parent.childElementCount === 0) {
                        parentDiv.remove();
                        this.kbElementCover("remove");
                        const screen = document.getElementsByClassName("kb-scren")[0];
                        screen.insertAdjacentHTML('beforeend', `<div class="kb-nokb"><p>There is no keybinding found for this page</p><div>`);      
                    } else {
                        const highlighted = document.querySelector(".kb-hl");
                        if (highlighted) {
                            highlighted.classList.remove("kb-hl");
                        }
                        parent.children[0].getElementsByTagName('a')[0].click();
                    }
                    
                });
            }
            
        });
    }
    
    private highlightCover(cover: HTMLElement, parentDiv: HTMLElement): void {
        // Remove previous highlight
        const highlighted = document.querySelector(".kb-hl");
        if (highlighted) {
            highlighted.classList.remove("kb-hl");
        }
    
        // Add highlight to selected element
        cover.classList.add("kb-hl");
    
        // Update position
        setTimeout(() => {
            const {top, left} = HP.getScreenPos(cover, parentDiv);
            parentDiv.animate([
                { top: parentDiv.style.top, left: parentDiv.style.left },
                { top: `${top}px`, left: `${left}px` }
            ], {
                duration: 300,
                easing: 'ease-in-out'
            });
        
            parentDiv.style.left = `${left}px`;
            parentDiv.style.top = `${top}px`;
        }, 100)
        
    }
    
    private setInitialPosition(firstEntry: Record<string, HTMLElement | string>, parentDiv: HTMLElement): void {
        
        if (firstEntry.a instanceof HTMLElement) {
            firstEntry.a.children[0].classList.add("kb-input-div");
            firstEntry.a.click();
        }
        setTimeout(() => {
            if (firstEntry.cover instanceof HTMLElement) {
                firstEntry.cover.classList.add("kb-hl");
    
                const { top, left } = HP.getScreenPos(firstEntry.cover, parentDiv);
                
                parentDiv.animate([
                    { top: "-500px", left: "-500px"},
                    { top: `${top}px`, left: `${left}px` }
                ], {
                    duration: 300,
                    easing: 'ease-in-out'
                });
                parentDiv.style.top = `${top}px`;
                parentDiv.style.left = `${left}px`;
            }

        },100);

        
    }

    /** settings */
    public async handleSettings(option:string):Promise<void> {
        this.extensionState.lastOption = option;
        const screen = document.createElement("div");
        screen.classList.add("kb-scren");   
        const settingsDiv = document.createElement("div");
        settingsDiv.id = "kb-settings";
        settingsDiv.style.right = "0px";
        screen.append(settingsDiv);

        this.body.append(screen);
        settingsDiv.animate([
            { right: '-420px' },
            { right: '0px' } 
        ], {
            duration: 300, 
            easing: 'ease-in-out'
        });
        
        const exitBtn = await HP.createExitBtn(settingsDiv, `<span>&times;</span>`,(e) => {
            this.extensionState.lastOption = null;
            const animation = settingsDiv.animate([
                { right: '0px' },
                { right: '-420px' }
            ], {
                duration: 300, 
                easing: 'ease-in-out'
            });
            animation.finished.then(() => {
                screen.remove();
            });
            
        },"kb-close", false);
        exitBtn.classList.add("kb-close");
    }

    
}

export default KB;