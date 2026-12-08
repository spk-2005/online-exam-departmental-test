import connectMongo from '@/pages/api/lib/mongodb';
import Response from '@/pages/api/lib/models/ResponseSheet';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({
      success: false,
      message: 'Method Not Allowed',
      allowedMethods: ['GET'],
    });
  }

  try {
    await connectMongo();

    const { username } = req.query;
    const sanitizedUsername = username ? username.toString().trim() : '';

    if (!sanitizedUsername) {
      return res.status(400).json({
        success: false,
        message: 'Username is required.',
      });
    }

    const aggregated = await Response.aggregate([
      { $match: { username: sanitizedUsername } },
      { $sort: { submittedAt: -1, createdAt: 1 } },
      {
        $group: {
          _id: {
            group: '$group',
            test: '$test',
            attemptId: { $ifNull: ['$attemptId', 'legacy'] },
          },
          totalQuestions: { $sum: 1 },
          marksScored: {
            $sum: { $cond: [{ $eq: ['$isCorrect', true] }, 1, 0] },
          },
          attemptedCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $ne: ['$selectedOption', null] },
                    { $ne: ['$selectedOption', ''] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          submittedAt: { $max: '$submittedAt' },
          submittedDate: { $first: '$submittedDate' },
          submittedTime: { $first: '$submittedTime' },
          timeTaken: { $first: '$timeTaken' },
        },
      },
      { $sort: { submittedAt: -1 } },
    ]);

    const history = aggregated.map((item) => {
      const total = item.totalQuestions || 0;
      const scored = item.marksScored || 0;
      const percentage = total > 0 ? ((scored / total) * 100).toFixed(2) : '0.00';

      return {
        group: item._id.group,
        test: item._id.test,
        attemptId: item._id.attemptId,
        marksScored: scored,
        totalQuestions: total,
        attemptedCount: item.attemptedCount || 0,
        percentage,
        submittedAt: item.submittedAt,
        submittedDate: item.submittedDate || '',
        submittedTime: item.submittedTime || '',
        timeTaken: item.timeTaken || '',
      };
    });

    return res.status(200).json({
      success: true,
      history,
      count: history.length,
    });
  } catch (error) {
    console.error('Error fetching response history:', error);
    const isDevelopment = process.env.NODE_ENV === 'development';
    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
      ...(isDevelopment && { error: error.message }),
    });
  }
}
