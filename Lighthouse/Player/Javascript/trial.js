/*
Ace Attorney Online - Trial data module (offline version)
Loads trial_data.json and trial_info.json from the case directory via synchronous XHR.
*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'trial',
	dependencies : ['trial_object_model', 'objects_diff'],
	init : function() {
		// initial_trial_data is extended according to model, and then set to readonly mode.
		if(!initial_trial_data) return;

		extendObjectWithModel(initial_trial_data, trial_object_model);
		Object.freeze(initial_trial_data);

		if('trialdata_diff' in _GET)
		{
			// Handle trial data diff if given : apply it onto the trial data.
			trial_data = patch(initial_trial_data, JSON.parse(_GET['trialdata_diff']));
		}
		else
		{
			// Else, trial_data is defined as a clone of initial_trial_data to keep original as reference.
			trial_data = objClone(initial_trial_data);
		}
	}
}));


//INDEPENDENT INSTRUCTIONS


//EXPORTED VARIABLES

var trial_data = null;


//EXPORTED FUNCTIONS


//END OF MODULE
Modules.complete('trial');
