export class OdooError extends Error {
    code: number;
    data: any;

    constructor(message: string, code: number, data: any) {
        super(message);
        this.name = "OdooError";
        this.code = code;
        this.data = data;
    }
}

export class OdooSessionExpiredError extends OdooError {
    constructor(message: string, code: number, data: any) {
        super(message, code, data);
        this.name = "OdooSessionExpiredError";
    }
}
