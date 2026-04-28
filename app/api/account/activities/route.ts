/**
 * User Activities API
 * GET /api/account/activities - Get recent user activities
 */

import { NextRequest, NextResponse } from 'next/server';
import { withAuth } from '@/lib/middleware';
import { getUserActivities } from '@/lib/activity-logger';
import { formatDistanceToNow } from 'date-fns';
import { de } from 'date-fns/locale';

export const dynamic = 'force-dynamic';

interface Activity {
  id: string;
  activityType: string;
  title: string;
  description: string | null;
  createdAt: Date;
  timeAgo: string;
  metadata?: Record<string, any>;
}

export const GET = withAuth(async (request: NextRequest, user: any) => {
  try {

    // Get limit from query params (default: 5)
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '5', 10);

    // Fetch activities
    const activities = await getUserActivities(user.id, limit);

    // Format activities with time ago
    const formattedActivities: Activity[] = activities.map((activity: any) => ({
      id: activity.id,
      activityType: activity.activityType,
      title: activity.title,
      description: activity.description,
      createdAt: activity.createdAt,
      timeAgo: formatDistanceToNow(activity.createdAt, {
        addSuffix: true,
        locale: de,
      }),
      metadata: activity.metadata ? JSON.parse(activity.metadata) : undefined,
    }));

    return NextResponse.json({
      activities: formattedActivities,
      total: formattedActivities.length,
    });
  } catch (error) {
    console.error('Error fetching activities:', error);
    return NextResponse.json(
      { error: 'Fehler beim Laden der Aktivitäten' },
      { status: 500 }
    );
  }
})

