type setting = "global" | "local";

interface global {
    isEnable: boolean;
    [key:string]: any
}
interface local {
    [key:string]: string
}

type storage = {
    [key:string]: any
}
type keyboardEventHandler = (event: KeyboardEvent) => void;
type mouseEventHandler = (event: Event) => void;
type callback = (arg?: string) => void;

type button = "button" | "submit" | "reset";

type elementOffset = {
    left: number;
    top: number;
    height: number;
    width: number;
    bLeft: number;
    bTop: number;
}

type nodeData = {
    path: string;
    node: HTMLElement;
    key?: string;
    offset: elementOffset;
}

type kbValue = {
    [key:string]: string;
}

type createButtonOptions = {
    text?: string;      
    type?: button; 
    dataset?: string; 
    html?: string;
    callback?: mouseEventHandler;   
}