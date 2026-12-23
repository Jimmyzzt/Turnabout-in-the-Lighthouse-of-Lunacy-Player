"use strict";
/*
Ace Attorney Online - Language management module

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'language',
	dependencies : ['nodes'],
	init : function() {}
}));

//INDEPENDENT INSTRUCTIONS



//EXPORTED VARIABLES
var lang = new Object();

var Languages = {
	request_list : new Object(), //request status of language files : undefined; 1 (being loaded); 2 (loaded)
	trigger_list : new Object(), //callback functions for language completion
	languages : ['en'], // Languages from which to load all strings (first is main; following used as fallback)
	
	setMainLanguage : function(language)
	{
		this.languages.unshift(language);
	},
	
	request : function(name, callback)
	{
		if(this.request_list[name] == 2) //language already loaded : run callback
		{
			callback();
		}
		else
		{
			if(!this.request_list[name]) //new language : mark it and start loading
			{
				this.request_list[name] = 1;
				this.trigger_list[name] = new Array();
				
				includeLanguage(name, this.languages);
			}
			this.trigger_list[name].push(callback); //insert new callback
		}
	},
	
	complete : function(name)
	{
		this.request_list[name] = 2; //mark as loaded
		
		//run all callbacks
		for(var i = 0; i < this.trigger_list[name].length; i++)
		{
			this.trigger_list[name][i]();
		}
	},
	
	requestFiles : function(names, callback)
	{
		// Clone the given names array to avoid any possible interference.
		var to_load = names.slice(0);
		
		for(var i = 0; i < to_load.length; i++)
		{
			this.request(to_load[i], (function(name){
				var name_index = to_load.indexOf(name);
				if(name_index >= 0)
				{
					to_load.splice(name_index, 1);
				}
				
				if(to_load.length == 0)
				{
					callback();
				}
			}).bind(undefined, to_load[i]));
		}
	} 
};

//EXPORTED FUNCTIONS
var offlineLanguages={"common":{"date_format":"d/m/Y","time_format":"H:i","home":"Home","search":"Games","manager":"Manager","forums":"Forums","help":"Help","about":"About","copyright_aao":"Ace Attorney Online © Unas & Spparrow 2006–<year>. It is forbidden to copy content from this website without the webmaster's consent.","copyright_capcom":"Ace Attorney® and associated properties are © Capcom, Ltd. Ace Attorney Online is not associated with Capcom and is run solely by fans.","disclaimer_title":"Disclaimer","disclaimer_text":"This website enables you to highlight your creativity. It is not a way to avoid buying Ace Attorney games.","profile_judge":"Judge"},"player":{"not_loaded":"The trial could not be loaded","trial_edited_since_save":"The trial has been edited since you saved your game. This might result in an inconsistent game.","trial_doesnt_match_save":"The save you provided was not created on this trial.","tech_save_env_not_initialised":"The saving environment was not initialised properly. Saving is disabled. Please report this issue on the forums and give a link to this page.","start":"Start","loading_sounds":"Loading sounds:","loading_images":"Loading images:","end":"The End","press":"Press","present":"Present","examine":"Examine","move":"Move","talk":"Talk","back":"Back","profiles":"Profiles","evidence":"Evidence","select":"Select","check":"Check","player_settings":"Settings","mute":"Mute","instant_text_typing":"Instant text typing","night_mode":"Night mode","pixelated":"Pixelated","text_speed":"Text speed","blip_volume":"Blip volume","expand_descriptions":"Expand descriptions","body_width":"Page width","screen_scale":"Screen scale","evidence_width":"Evidence width","settings_width":"Settings width","panel_arrangement":"Panel arrangement","tab_position":"Tab position","narrow_mode":"Narrow mode","hide_header":"Hide header","fullscreen":"Fullscreen","action_proceed":"Proceed","action_back":"Back","action_press_present":"Press / Present","action_statements":"Statement navigation","option_navigation":"Option navigation","player_saves":"Game saves","save_new":"New save","load_latest":"Load latest","save_explain":"Game saves are stored in your web browser. If you go to a different computer or if your browser's cache is cleared, you will lose your saves.\n\nTo avoid that, or to share saved games with other people, you can right click the save link, copy the link address, and store it in a safer place.","save_error_game_not_started":"You cannot save the game before starting it.","save_error_pending_timer":"You cannot save during a timed frame. Please wait.","save_error_frame_typing":"You cannot save while the text is typing. Please wait.","player_debug":"Debugger","debug_status":"Player status","frame_id":"Frame ID#","frame_index":"Frame index","debug_vars":"Variables","add_var":"Define a variable","var_name":"Name of the variable","debug_cr":"Court records","debug_scenes":"Scenes","debug_frames":"Frames","show_frame":"Watch another frame","text_engine_missing_closing_tag":"A closing tag for a text effect is missing. The game cannot continue."}};
function includeLanguage(name){Object.assign(lang,offlineLanguages[name]);setTimeout(()=>Languages.complete(name),0)}
function l(str)
{
	if(lang[str])
	{
		return Bilingual.zh && AAOTranslations.engine[str] || lang[str];
	}
	else
	{
		//console.warn('Missing language line : ' + str);
		return str;
	}
}

// Load a language string and perform locale variable replacement
function lr(str, localevars)
{
	return l(str).replace(/<(\w+)>/g, function(match, name)
	{
		return localevars[name] || name;
	});
}

// Translate a node and all of its children
function translateNode(node)
{
	function getTranslation(node, string_name)
	{
		return l(string_name).replace(/<(\w+)>/g, function(match, name)
		{
			return node.getAttribute('data-localevar-'+name) || name;
		});
	}
	
	var string_name;
	
	if(string_name = node.getAttribute('data-locale-content'))
	{
		//Translate the content of the element
		setNodeTextContents(node, getTranslation(node, string_name));
	}
	
	if(string_name = node.getAttribute('data-locale-value'))
	{
		//Translate value of the element
		node.value = getTranslation(node, string_name);
	}
	
	if(string_name = node.getAttribute('data-locale-placeholder'))
	{
		//Translate placeholder of the element
		node.placeholder = getTranslation(node, string_name);
	}
	
	if(string_name = node.getAttribute('data-locale-before'))
	{
		//Translate content to be included before in CSS
		node.setAttribute('data-include-before', getTranslation(node, string_name));
	}
	
	if(node.childNodes.length > 0)
	{
		for(var i = 0; i < node.childNodes.length; i++)
		{
			if(node.childNodes[i].nodeType == 1)
			{
				translateNode(node.childNodes[i]);
			}
		}
	}
}

//END OF MODULE
Modules.complete('language');
