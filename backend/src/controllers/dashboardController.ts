import { Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { LegalRequest } from '../models/LegalRequest';
import { AuthenticatedRequest } from '../middleware/auth';

interface StatusCountRow {
  _id: string;
  count: number;
}

export async function getDashboardSummary(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const matchStage: Record<string, unknown> =
      user.role === 'customer'
        ? { customerId: new mongoose.Types.ObjectId(user._id) }
        : {};

    const [result] = await LegalRequest.aggregate([
      { $match: matchStage },
      {
        $facet: {
          statusCounts: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 }
              }
            }
          ],
          recentActivity: [
            { $sort: { updatedAt: -1 } },
            { $limit: 5 },
            {
              $lookup: {
                from: 'users',
                localField: 'customerId',
                foreignField: '_id',
                as: 'customer',
                pipeline: [{ $project: { name: 1, company: 1 } }]
              }
            },
            {
              $project: {
                _id: 1,
                requestCode: 1,
                title: 1,
                category: 1,
                status: 1,
                priority: '$caseDetails.priority',
                assignedTo: 1,
                createdAt: 1,
                updatedAt: 1,
                customer: { $arrayElemAt: ['$customer', 0] },
                latestUpdate: { $arrayElemAt: ['$statusHistory', -1] }
              }
            }
          ],
          categoryBreakdown: [
            {
              $group: {
                _id: '$category',
                count: { $sum: 1 }
              }
            },
            { $sort: { count: -1 } },
            {
              $project: {
                _id: 0,
                category: '$_id',
                count: 1
              }
            }
          ],
          monthlyStatistics: [
            {
              $group: {
                _id: {
                  year: { $year: '$createdAt' },
                  month: { $month: '$createdAt' }
                },
                count: { $sum: 1 }
              }
            },
            { $sort: { '_id.year': -1, '_id.month': -1 } },
            { $limit: 6 },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            {
              $project: {
                _id: 0,
                year: '$_id.year',
                month: '$_id.month',
                count: 1
              }
            }
          ]
        }
      }
    ]);

    const countsMap: Record<string, number> = {};
    for (const row of (result?.statusCounts ?? []) as StatusCountRow[]) {
      countsMap[row._id] = row.count;
    }

    const totalRequests = Object.values(countsMap).reduce((sum, n) => sum + n, 0);
    const pendingRequests =
      (countsMap['Submitted'] ?? 0) +
      (countsMap['Under Review'] ?? 0) +
      (countsMap['Awaiting Customer Information'] ?? 0);
    const inProgressRequests =
      (countsMap['Assigned'] ?? 0) + (countsMap['In Progress'] ?? 0);
    const completedRequests = countsMap['Completed'] ?? 0;
    const rejectedRequests = countsMap['Rejected'] ?? 0;

    res.status(200).json({
      summary: {
        totalRequests,
        pendingRequests,
        inProgressRequests,
        completedRequests,
        rejectedRequests,
        statusBreakdown: countsMap
      },
      recentActivity: result?.recentActivity ?? [],
      categoryBreakdown: result?.categoryBreakdown ?? [],
      monthlyStatistics: result?.monthlyStatistics ?? []
    });
  } catch (err) {
    next(err);
  }
}

export async function getDashboardReports(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = req.user!;
    const matchStage: Record<string, unknown> =
      user.role === 'customer'
        ? { customerId: new mongoose.Types.ObjectId(user._id) }
        : {};

    const [report] = await LegalRequest.aggregate([
      { $match: matchStage },
      {
        $facet: {
          byCategory: [
            {
              $group: {
                _id: '$category',
                total: { $sum: 1 },
                completed: {
                  $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
                },
                active: {
                  $sum: {
                    $cond: [
                      {
                        $in: [
                          '$status',
                          [
                            'Submitted',
                            'Under Review',
                            'Assigned',
                            'In Progress',
                            'Awaiting Customer Information'
                          ]
                        ]
                      },
                      1,
                      0
                    ]
                  }
                }
              }
            },
            { $sort: { total: -1 } },
            {
              $project: {
                _id: 0,
                category: '$_id',
                total: 1,
                completed: 1,
                active: 1
              }
            }
          ],
          byMonth: [
            {
              $group: {
                _id: {
                  year: { $year: '$createdAt' },
                  month: { $month: '$createdAt' }
                },
                total: { $sum: 1 },
                completed: {
                  $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
                }
              }
            },
            { $sort: { '_id.year': 1, '_id.month': 1 } },
            {
              $project: {
                _id: 0,
                year: '$_id.year',
                month: '$_id.month',
                total: 1,
                completed: 1
              }
            }
          ],
          byPriority: [
            {
              $group: {
                _id: '$caseDetails.priority',
                count: { $sum: 1 }
              }
            },
            {
              $project: {
                _id: 0,
                priority: '$_id',
                count: 1
              }
            }
          ]
        }
      }
    ]);

    res.status(200).json({
      byCategory: report?.byCategory ?? [],
      byMonth: report?.byMonth ?? [],
      byPriority: report?.byPriority ?? []
    });
  } catch (err) {
    next(err);
  }
}
