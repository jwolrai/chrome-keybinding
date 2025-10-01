class Helper {

    private static exitBtnId = "exit-btn-kd";

    static async #getAllSettingFromStorage(): Promise<storage | void>  {
        const allData = await chrome.storage.local.get(null);
        return allData;
    }

    static getElementOffset(el: Element): elementOffset {
        const rt = el.getBoundingClientRect();
        const parentRt = (el.parentNode as Element).getBoundingClientRect();
    
        return {
            left: rt.left - parentRt.left,
            top: rt.top - parentRt.top,
            height: rt.height,
            width: rt.width,
            bLeft: rt.left,
            bTop: rt.top,
        };
    }

    static getElementPath(el: Element): number[] {
        let node: Element | null = el;
        const posArr:number[] = [];  
        while(node && node.tagName.toLowerCase() != "body") {
            const parent = node.parentNode as ParentNode & Element;
            if(!parent) break;

            const children = parent.children;
            const nodeIndex = Array.prototype.indexOf.call(children, node);
            if (nodeIndex !== -1) {
                posArr.push(nodeIndex);
            }
            node =  node.parentNode as Element;
        }
        return posArr.reverse();
    }

    static isElementVisibleBehindAnother(element:HTMLElement): boolean {
    
        const rect = element.getBoundingClientRect();

        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const topElement = document.elementFromPoint(centerX, centerY);
    
        return topElement === element;
    }

    static getAllNode(kbValues:kbValue, body:HTMLElement): nodeData[] {
        const nodeArr:nodeData[] = [];

        for(const path in kbValues) {
            const nodes = path.split(",");
            let lastNode:HTMLElement | null = body;
            for(const node of nodes){
                lastNode = lastNode?.children[parseInt(node)] as HTMLElement;
                if(!lastNode) break;
            }
            if(lastNode) {
                nodeArr.push({
                    path,
                    node: lastNode,
                    key: kbValues[path],
                    offset: Helper.getElementOffset(lastNode)
                })
            }
        }
        return nodeArr;
    }

    static isIframeReady(iframe: HTMLIFrameElement): Document | null  {
        try {
            const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
            if ( iframeDoc.readyState  == 'complete' ) {
                return iframeDoc;
            }
        } catch (e) {
        }
        return null;
    }

    static createButton(options: createButtonOptions): HTMLButtonElement {
        const {
            text,
            type = "button",            
        } = options;
        const button = document.createElement("button");
        button.textContent = text;
        if(options.html) {
            button.innerHTML = options.html;
        }
        button.type = type;
        
        if (options.dataset) {
            button.dataset.kb = options.dataset;
        }
        if(options.callback) {
            button.addEventListener("click", options.callback);
        }
    
        return button;
    }

    static async createExitBtn(parent:HTMLElement, text:string, cb:mouseEventHandler,className:string = "kb-exit-btn", animate: boolean = true): Promise<HTMLButtonElement> {
        
        const callback = async (e:Event) => {
            
            if(animate) {
                console.log("inside animation")
                const animation = exitBtn.animate([
                    { right: '50px' },
                    { right: '-300px' }
                ], {
                    duration: 300, 
                    easing: 'ease-in-out'
                });
                exitBtn.style.right = "-300px";
                await animation.finished;
            }
            (e.target as HTMLElement).remove();
            cb(e);
        }
       
        let options:createButtonOptions = {type: "button", callback, [Helper.hasHtmlElement(text) ? "html": "text"]: text};

        const exitBtn =  Helper.createButton(options);
        exitBtn.id = Helper.exitBtnId;
        exitBtn.classList.add(className);
        parent.append(exitBtn);
        if(animate) {
            const animation = exitBtn.animate([
                { bottom: '150%' },
                { bottom: '20px' } 
            ], {
                duration: 500, 
                easing: 'ease-in-out'
            });
            exitBtn.style.bottom = "20px"
            await animation.finished;;
        }
        return exitBtn;
    }

    static getScreenPos(rel:HTMLElement, act: HTMLElement): {top: number, left: number} {
        const relRt = Helper.getElementOffset(rel as Element);
        const actRt = act.getBoundingClientRect();

        const scWidth = screen.width;
        const scHeight = window.innerHeight - 20;
        // if in range screen range
        let left:number;
        let top = (relRt.bTop + relRt.height + 4);
        if(relRt.bLeft < scWidth/2) {
            //show on right
            left = (relRt.bLeft + relRt.width + 4);
        } else {
            // show on left
            left = (relRt.bLeft - actRt.width - 4);
        }
    
        if((top + actRt.height) > scHeight) {
            top =  top - relRt.height - actRt.height - 8;
        } 
        return {left, top}
    }
    
    static hasHtmlElement(str:string) {
        // Create a temporary DOM element
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = str;
        
        // Check if the parsed content contains any nodes other than just text
        return tempDiv.childNodes.length > 0 && Array.from(tempDiv.childNodes).some(node => node.nodeType === 1);
    }

}

export default Helper;