import { adminDb }
    from "@/library/firebaseAdmin";

export async function POST(req) {

    const body =
        await req.json();

    await adminDb
        .collection(
            "notifications"
        )
        .add(body);

    return Response.json({
        success: true
    });

}