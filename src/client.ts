import type {
    OdooRpcRequest,
    OdooRpcResponse,
    OdooSearchReadOptions,
} from "./types";
import { OdooError, OdooSessionExpiredError } from "./errors";

/**
 * A typed wrapper for Odoo models to enable perfect field inference.
 */
export class OdooModel<T> {
    private client: OdooClient<any>;
    private modelName: string;

    constructor(client: OdooClient<any>, modelName: string) {
        this.client = client;
        this.modelName = modelName;
    }

    /**
     * Standard Odoo search_read method with perfect field inference.
     */
    async searchRead<F extends keyof T>(
        domain: any[] = [],
        fields: F[] = [],
        options: { offset?: number; limit?: number; order?: string; context?: any } = {}
    ): Promise<(Pick<T, F> & { id: number })[]> {
        return this.client.searchRead<T, F>(this.modelName, domain, fields, options) as any;
    }

    /**
     * Modern Odoo web_search_read method with perfect field inference.
     */
    async webSearchRead<F extends keyof T>(
        options: OdooSearchReadOptions<T, F> = {}
    ): Promise<{
        records: (Pick<T, F> & { id: number })[];
        length: number
    }> {
        return this.client.webSearchRead<T, F>(this.modelName, options) as any;
    }

}

/**
 * Default empty model map for untyped usage.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface DefaultModelMap { }

export class OdooClient<ModelMap extends Record<string, any> = DefaultModelMap> {
    private baseUrl: string;
    private sessionId: string | null = null;
    private requestId = 0;

    constructor(baseUrl: string) {
        this.baseUrl = baseUrl.replace(/\/$/, "");
    }

    /**
     * Returns a typed helper for a specific Odoo model.
     * 
     * If a ModelMap is provided to OdooClient, the interface is inferred automatically:
     * @example
     * interface MyModels {
     *   'res.partner': OdooPartner;
     *   'res.users': OdooUser;
     * }
     * const odoo = new OdooClient<MyModels>('/odoo');
     * const Partner = odoo.model('res.partner'); // Infers OdooModel<OdooPartner>
     * 
     * For models not in the map, you can still provide the type manually:
     * @example
     * const Custom = odoo.model<CustomInterface>('custom.model');
     */
    model<K extends keyof ModelMap>(name: K): OdooModel<ModelMap[K]>;
    model<T>(name: string): OdooModel<T>;
    model(name: string): OdooModel<any> {
        return new OdooModel<any>(this, name);
    }

    /**
     * Sets the session ID explicitly.
     */
    setSessionId(sessionId: string) {
        this.sessionId = sessionId;
    }

    /**
     * Authenticate against Odoo database
     */
    async authenticate(db: string, login: string, password: string): Promise<any> {
        const url = `${this.baseUrl}/web/session/authenticate`;
        this.requestId += 1;

        const payload = {
            id: this.requestId,
            jsonrpc: "2.0",
            method: "call",
            params: {
                db,
                login,
                password,
            },
        };

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        };

        const response = await fetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
            credentials: "include",
            mode: "cors",
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        if (data.error) {
            throw new Error(
                `Odoo Auth Error [${data.error.code}]: ${data.error.message}\n${JSON.stringify(
                    data.error.data
                )}`
            );
        }

        if (data.result.session_id) {
            this.sessionId = data.result.session_id;
        }

        return data.result;
    }

    /**
     * Get session information from Odoo
     */
    async getSessionInfo(): Promise<any> {
        const url = `${this.baseUrl}/web/session/get_session_info`;
        this.requestId += 1;

        const payload = {
            id: this.requestId,
            jsonrpc: "2.0",
            method: "call",
            params: {},
        };

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        };

        const response = await fetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
            credentials: "include",
            mode: "cors",
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();

        if (data.error) {
            throw new Error(
                `Odoo Session Error [${data.error.code}]: ${data.error.message}\n${JSON.stringify(
                    data.error.data
                )}`
            );
        }

        return data.result;
    }

    /**
     * Check if the user is currently logged in
     */
    async isLogged(): Promise<boolean> {
        try {
            const sessionInfo = await this.getSessionInfo();
            return !!sessionInfo.uid;
        } catch (error) {
            console.error("isLogged check failed:", error);
            return false;
        }
    }

    /**
     * Destroy the current session
     */
    async logout(): Promise<void> {
        const url = `${this.baseUrl}/web/session/destroy`;
        this.requestId += 1;

        const payload = {
            id: this.requestId,
            jsonrpc: "2.0",
            method: "call",
            params: {},
        };

        await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
            credentials: "include",
            mode: "cors",
        });

        this.sessionId = null;
    }

    /**
     * Generic call method for Odoo JSON-RPC
     */
    async call<T = any>(
        model: string,
        method: string,
        args: any[] = [],
        kwargs: any = {}
    ): Promise<T> {
        const url = `${this.baseUrl}/web/dataset/call_kw/${model}/${method}`;

        this.requestId += 1;

        const payload: OdooRpcRequest = {
            id: this.requestId,
            jsonrpc: "2.0",
            method: "call",
            params: {
                model,
                method,
                args,
                kwargs,
            },
        };

        const headers: Record<string, string> = {
            "Content-Type": "application/json",
            "Accept": "application/json",
        };

        if (this.sessionId && typeof document === 'undefined') {
            headers["Cookie"] = `session_id=${this.sessionId}`;
        }

        const response = await fetch(url, {
            method: "POST",
            headers,
            body: JSON.stringify(payload),
            credentials: "include",
            mode: "cors",
        });

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status} ${response.statusText}`);
        }

        const data: OdooRpcResponse<T> = await response.json();

        if (data.error) {
            const errorData = data.error;
            const isSessionExpired =
                errorData.data?.name === "odoo.http.SessionExpiredException" ||
                errorData.message === "Session expired" ||
                errorData.code === 100;

            if (isSessionExpired) {
                this.sessionId = null;
                throw new OdooSessionExpiredError(
                    errorData.message,
                    errorData.code,
                    errorData.data
                );
            }

            throw new OdooError(
                `Odoo Error [${errorData.code}]: ${errorData.message}`,
                errorData.code,
                errorData.data
            );
        }

        return data.result as T;
    }

    /**
     * Helper for web_search_read
     */
    async webSearchRead<T, F extends keyof T = keyof T>(
        model: string,
        options: OdooSearchReadOptions<T, F> = {}
    ): Promise<{
        records: T[];
        length: number
    }> {

        const {
            domain = [],
            fields,
            specification,
            offset = 0,
            limit = 80,
            order = "",
            context = {},
            count_limit,
        } = options as any;

        const kwargs: any = {
            domain,
            offset,
            limit,
            order,
            context,
        };

        if (count_limit !== undefined) {
            kwargs.count_limit = count_limit;
        }

        if (specification) {
            kwargs.specification = specification;
        } else if (fields && fields.length > 0) {
            kwargs.specification = (fields as string[]).reduce((acc, field) => {
                acc[field] = {};
                return acc;
            }, {} as Record<string, any>);
        } else {
            kwargs.specification = {};
        }

        return this.call(model, "web_search_read", [], kwargs);
    }

    /**
     * Standard Odoo search_read method.
     */
    async searchRead<T, F extends keyof T = keyof T>(
        model: string,
        domain: any[] = [],
        fields: F[] = [],
        options: { offset?: number; limit?: number; order?: string; context?: any } = {}
    ): Promise<T[]> {
        const { offset = 0, limit = 0, order = "", context = {} } = options;

        const kwargs = {
            domain,
            fields,
            offset,
            limit,
            order,
            context,
        };

        return this.call(model, "search_read", [], kwargs);
    }
}
