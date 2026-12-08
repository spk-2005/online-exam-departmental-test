// pages/api/responses/submit.js
import connectMongo from '@/pages/api/lib/mongodb';
import Response from '@/pages/api/lib/models/ResponseSheet';

let legacyIndexChecked = false;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    await connectMongo();

    // Drop any legacy unique index that lacked attemptId so multiple attempts can be stored
    if (!legacyIndexChecked) {
      try {
        const indexes = await Response.collection.indexes();
        for (const idx of indexes) {
          if (
            idx.unique &&
            idx.key &&
            idx.key.username &&
            idx.key.group &&
            idx.key.test &&
            idx.key.questionId &&
            !idx.key.attemptId
          ) {
            await Response.collection.dropIndex(idx.name);
          }
        }
        legacyIndexChecked = true;
      } catch (idxErr) {
        console.warn('Index check/drop warning:', idxErr.message);
      }
    }

    const { responses, attemptId: bodyAttemptId } = req.body;

    if (!responses || !Array.isArray(responses)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid responses data' 
      });
    }

    // Validate required fields for each response
    for (const response of responses) {
      if (!response.username || !response.group || !response.test || !response.questionId || !response.questionText || !response.options || !response.correctAnswer) {
        return res.status(400).json({ 
          success: false, 
          error: 'Missing required fields in response data' 
        });
      }
    }

    const fallbackAttemptId = bodyAttemptId || `attempt_${Date.now()}`;

    // Use bulkWrite for better performance with large datasets
    const bulkOperations = responses.map(response => {
      const attemptId = response.attemptId || fallbackAttemptId;
      return {
        updateOne: {
          filter: {
            username: response.username,
            group: response.group,
            test: response.test,
            attemptId,
            questionId: response.questionId
          },
          update: {
            $set: {
              attemptId,
              questionText: response.questionText,
              options: response.options,
              correctAnswer: response.correctAnswer,
              correctOption: response.correctOption,
              selectedOption: response.selectedOption,
              isCorrect: response.isCorrect,
              markedForReview: response.markedForReview,
              status: response.status,
              submittedAt: new Date(response.submittedAt),
              submittedDate: response.submittedDate,
              submittedTime: response.submittedTime,
              timeTaken: response.timeTaken,
              timeElapsed: response.timeElapsed
            }
          },
          upsert: true // Insert if doesn't exist, update if exists
        }
      };
    });

    const result = await Response.bulkWrite(bulkOperations);

    return res.status(200).json({
      success: true,
      message: 'Responses saved successfully',
      data: {
        inserted: result.upsertedCount,
        updated: result.modifiedCount,
        matched: result.matchedCount
      }
    });

  } catch (error) {
    console.error('Error saving responses:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to save responses',
      details: error.message
    });
  }
}