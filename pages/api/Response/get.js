import connectMongo from '@/pages/api/lib/mongodb';
import Response from '@/pages/api/lib/models/ResponseSheet';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ 
      message: 'Method Not Allowed',
      allowedMethods: ['GET']
    });
  }

  try {
    await connectMongo();

    const { username, group, test, attemptId } = req.query;

    // Input validation
    if (!username || !group || !test) {
      return res.status(400).json({ 
        message: 'Missing required query parameters: username, group, or test.',
        requiredParams: ['username', 'group', 'test']
      });
    }

    // Sanitize input parameters
    const sanitizedUsername = username.toString().trim();
    const sanitizedGroup = group.toString().trim();
    const sanitizedTest = test.toString().trim();
    const sanitizedAttemptId = attemptId ? attemptId.toString().trim() : '';

    if (!sanitizedUsername || !sanitizedGroup || !sanitizedTest) {
      return res.status(400).json({ 
        message: 'Query parameters cannot be empty or contain only whitespace.'
      });
    }

    const queryFilter = {
      username: sanitizedUsername,
      group: sanitizedGroup,
      test: sanitizedTest,
    };

    if (sanitizedAttemptId === 'legacy') {
      queryFilter.$or = [{ attemptId: null }, { attemptId: { $exists: false } }];
    } else if (sanitizedAttemptId) {
      queryFilter.attemptId = sanitizedAttemptId;
    } else {
      // Fallback: if no attemptId passed, pick the most recent attemptId for this test
      const latestDoc = await Response.findOne(queryFilter)
        .sort({ submittedAt: -1, createdAt: -1 })
        .select('attemptId')
        .lean();
      if (latestDoc?.attemptId) {
        queryFilter.attemptId = latestDoc.attemptId;
      } else if (latestDoc) {
        queryFilter.$or = [{ attemptId: null }, { attemptId: { $exists: false } }];
      }
    }

    // Find all responses for the given user, group, test, and attempt
    const responses = await Response.find(queryFilter).sort({ createdAt: 1 }); // Sort by creation time for consistent order

    if (!responses || responses.length === 0) {
      return res.status(200).json({ 
        success: true, 
        responses: [],
        message: 'No responses found for this user and test.'
      });
    }

    res.status(200).json({ 
      success: true, 
      responses,
      count: responses.length
    });

  } catch (error) {
    console.error('Error fetching responses:', error);
    
    // Don't expose internal error details in production
    const isDevelopment = process.env.NODE_ENV === 'development';
    
    res.status(500).json({ 
      message: 'Internal Server Error',
      ...(isDevelopment && { error: error.message })
    });
  }
}