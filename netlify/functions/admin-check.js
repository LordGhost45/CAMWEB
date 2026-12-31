javascript
exports.handler = async (event) => {
    const headers = {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": process.env.SITE_URL || "*",
        "Access-Control-Allow-Headers": "Authorization, Content-Type",
        "Access-Control-Allow-Methods": "GET, OPTIONS"
    };

    if (event.httpMethod === "OPTIONS") {
        return { statusCode: 204, headers, body: "" };
    }

    if (event.httpMethod !== "GET") {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: "Méthode non autorisée." })
        };
    }

    try {
        const token = event.headers.authorization?.replace(/^Bearer\s+/i, "");

        if (!token) {
            return {
                statusCode: 401,
                headers,
                body: JSON.stringify({ error: "Connexion requise." })
            };
        }

        const url = process.env.SUPABASE_URL;
        const key = process.env.SUPABASE_PUBLISHABLE_KEY;

        if (!url || !key) {
            throw new Error("Configuration Supabase manquante.");
        }

        const authResponse = await fetch(`${url}/auth/v1/user`, {
            headers: {
                apikey: key,
                Authorization: `Bearer ${token}`
            }
        });

        if (!authResponse.ok) {
            return {
                statusCode: 401,
                headers,
                body: JSON.stringify({ error: "Session invalide." })
            };
        }

        const user = await authResponse.json();

        const adminResponse = await fetch(
            `${url}/rest/v1/admins?id=eq.${encodeURIComponent(user.id)}&select=id,role`,
            {
                headers: {
                    apikey: key,
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (!adminResponse.ok) {
            throw new Error("Vérification des droits impossible.");
        }

        const admins = await adminResponse.json();

        if (!admins.some(admin => admin.role === "admin")) {
            return {
                statusCode: 403,
                headers,
                body: JSON.stringify({ error: "Accès administrateur refusé." })
            };
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                authorized: true,
                message: "Administrateur authentifié."
            })
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: "Erreur interne du serveur." })
        };
    }
};