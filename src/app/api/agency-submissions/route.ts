import { NextResponse } from "next/server";

import { reviewErrorMessage } from "@/lib/auth/review-errors";
import { agencySubmissionService, authService } from "@/lib/container";

export async function POST(request: Request) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    const user = await authService.getUserFromSession(token);
    const body = await request.json();
    const submission = await agencySubmissionService.submit(user, body);
    const visible = { ...submission };
    delete visible.pendingReview;
    delete visible.approvalClaimedAt;
    return NextResponse.json({ submission: visible }, { status: 201 });
  } catch (error) {
    const message = reviewErrorMessage(error);
    const status = message.includes("verification") ? 401 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
