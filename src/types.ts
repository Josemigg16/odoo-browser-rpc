export interface OdooIdentity {
    realm: string;
    uid: number;
    username: string;
    name: string;
    context: OdooContext;
}

export interface OdooContext {
    lang: string;
    tz: string;
    uid: number;
    allowed_company_ids?: number[];
    [key: string]: any;
}

export interface OdooSearchReadOptions<T = any, F extends keyof T = keyof T> {
    domain?: any[];
    fields?: F[]; // Now using the specific field keys to drive return type
    specification?: Partial<Record<keyof T, any>>;
    offset?: number;
    limit?: number;
    order?: string;
    context?: OdooContext;
    count_limit?: number;
}

export interface OdooCallKwParams {
    model: string;
    method: string;
    args: any[];
    kwargs: {
        context?: OdooContext;
        [key: string]: any;
    };
}

export interface OdooRpcRequest {
    id: number;
    jsonrpc: "2.0";
    method: "call";
    params: OdooCallKwParams;
}

export interface OdooRpcResponse<T = any> {
    jsonrpc: "2.0";
    id: number;
    result?: T;
    error?: {
        code: number;
        message: string;
        data: any;
    };
}
