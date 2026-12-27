"use strict";
/*
Ace Attorney Online - Player court records manager

*/

//MODULE DESCRIPTOR
Modules.load(new Object({
	name : 'player_courtrecord',
	dependencies : ['engine_events', 'trial', 'trial_data', 'nodes', 'language', 'page_loaded', 'player_debug', 'expression_engine'],
	init : function(){
		if(trial_data)
		{
			// If a trial is actually loaded...
			var evidence = document.getElementById('cr_evidence_list');
			for(var i = 1; i < trial_data.evidence.length; i++)
			{
				evidence.appendChild(generateCrElement('evidence', trial_data.evidence[i].id));
			}
			
			var profiles = document.getElementById('cr_profiles_list');
			for(var i = 1; i < trial_data.profiles.length; i++)
			{
				profiles.appendChild(generateCrElement('profiles', trial_data.profiles[i].id));
			}
			
			register_custom_function('evidence_is_revealed', function(type, id){
				var real_type = (type == 'preuve' || type == 'evidence') ? 'evidence' : 'profiles';
				return !getRowById(real_type, id).hidden;
			});
		}
	}
}));

//INDEPENDENT INSTRUCTIONS
function generateCrElement(type, id)
{
	var elt = getRowById(type, id);
	
	var elt_container = document.createElement('div');
	elt_container.id = 'cr_' + type + '_' + id;
	addClass(elt_container, 'evidence_display');
	
	var summary = document.createElement('div');
	addClass(summary, 'summary');
	populateCrElementSummary(summary, type, elt);
	registerEventHandler(summary, 'click', selectCrElement.bind(undefined, type, id), false);
	elt_container.appendChild(summary);
	
	var details = document.createElement('div');
	details.id = 'screen-details-' + type + '_' + id;
	addClass(details, 'details thin-bars');
	
		var description = document.createElement('div');
		Bilingual.bind(description,type+'.'+elt.id+'.description',elt.description);
		addClass(description, 'description');
		details.appendChild(description);
		
		var bottom_bar = document.createElement('div');
		addClass(bottom_bar, 'buttonbar-bottom');
		details.appendChild(bottom_bar);
			
			if(elt.check_button_data && elt.check_button_data.length > 0)
			{
				var check = document.createElement('a');
				addClass(check, 'bs-button bottomright');
				check.setAttribute('data-locale-content', 'check');
				check.href = 'javascript: checkCrElement("' + type + '", ' + id + ')';
				bottom_bar.appendChild(check);
			}
		
		translateNode(details);
	
	elt_container.appendChild(details);
	
	elt_container.hidden = elt.hidden;
	
	return elt_container;
}

// Keep zoom local to the full-size page, independent of thumbnails and translation.
function setupEvidenceZoom(page, img)
{
	let zoom = 1, x = 0, y = 0, drag;
	img.draggable = false;
	function draw() {
		const w = page.clientWidth, h = page.clientHeight;
		const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight) * zoom;
		const limitX = Math.abs(img.naturalWidth * scale - w) / 2;
		const limitY = Math.abs(img.naturalHeight * scale - h) / 2;
		x = Math.max(-limitX, Math.min(limitX, x));
		y = Math.max(-limitY, Math.min(limitY, y));
		img.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + zoom + ')';
		page.classList.toggle('zoomed', zoom !== 1);
	}
	page.resetZoom = function() {
		zoom = 1;
		x = y = 0;
		drag = null;
		img.style.transform = '';
		page.classList.remove('zoomed');
	};
	page.ondblclick = page.resetZoom;
	page.addEventListener('wheel', function(e) {
		if (!img.naturalWidth || !e.deltaY || e.ctrlKey) return;
		e.preventDefault();
		const rect = page.getBoundingClientRect();
		const next = Math.max(0.5, Math.min(8, zoom * Math.pow(1.2, -Math.sign(e.deltaY))));
		if (Math.abs(next - 1) < 0.001) return page.resetZoom();
		x += (e.clientX - rect.left - rect.width / 2 - x) * (1 - next / zoom);
		y += (e.clientY - rect.top - rect.height / 2 - y) * (1 - next / zoom);
		zoom = next;
		draw();
	}, {passive: false});
	page.onpointerdown = function(e) {
		if (zoom === 1 || e.button !== 0 || !e.isPrimary) return;
		page.setPointerCapture(e.pointerId);
		drag = {id:e.pointerId, dx:e.clientX - x, dy:e.clientY - y};
	};
	page.onpointermove = function(e) {
		if (!drag || drag.id !== e.pointerId) return;
		x = e.clientX - drag.dx;
		y = e.clientY - drag.dy;
		draw();
	};
	page.onlostpointercapture = function() { drag = null; };
}

function setupEvidenceText(page, key, content)
{
	const controls = document.createElement('div');
	controls.className = 'evidence-font';
	controls.innerHTML = '<button type="button">−</button><button type="button">100%</button><button type="button">+</button>';
	const [minus, reset, plus] = controls.children;
	const copy = document.createElement('div');
	page.append(controls, copy);
	Bilingual.bind(copy, key, content);
	let size = 100;
	function resize(value) {
		size = Math.max(60, Math.min(400, value));
		copy.style.fontSize = reset.textContent = size + '%';
		minus.disabled = size === 60;
		plus.disabled = size === 400;
	}
	minus.onclick = () => resize(size - 20);
	plus.onclick = () => resize(size + 20);
	reset.onclick = () => resize(100);
	page.addEventListener('wheel', e => {
		if (!e.ctrlKey || !e.deltaY) return;
		e.preventDefault();
		resize(size - Math.sign(e.deltaY) * 20);
	}, {passive:false});
}

function checkCrElement(type, id)
{
	var current_page = 0;
	function openPage(page_index)
	{
		removeClass(pagination.childNodes[current_page], 'open');
		addClass(pagination.childNodes[page_index], 'open');
		removeClass(contents.childNodes[current_page], 'open');
		addClass(contents.childNodes[page_index], 'open');
		
		current_page = page_index;
		contents.childNodes[page_index].resetZoom?.();
		showEvidenceTranslation(elt.check_button_data[page_index], type+'.'+id+'.page'+page_index);
	}
	
	var elt = getRowById(type, id);
	
	if(elt.check_button_data && elt.check_button_data.length > 0)
	{
		var pagination = document.getElementById('cr-item-check-pagination');
		var contents = document.getElementById('cr-item-check-contents');
		
		emptyNode(pagination);
		emptyNode(contents);
		
		for(var i = 0; i < elt.check_button_data.length; i++)
		{
			var data = elt.check_button_data[i];
			
			var pagination_link = document.createElement('a');
			var contents_div = document.createElement('div');
			
			registerEventHandler(pagination_link, 'click', (function(i){
				openPage(i);
			}).bind(undefined, i), false);
			addClass(contents_div, data.type);
			
			switch(data.type)
			{
				case 'text':
					// Pagination
					Bilingual.bind(pagination_link,type+'.'+id+'.page'+i,data.content,75);
					
					// Contents
					setupEvidenceText(contents_div,type+'.'+id+'.page'+i,data.content);
					break;
				
				case 'image':
					// Pagination
					var thumbnail = new Image();
					thumbnail.src = data.content;
					pagination_link.appendChild(thumbnail);
					
					// Contents
					var img = new Image();
					img.src = data.content;
					setupEvidenceZoom(contents_div, img);
					contents_div.appendChild(img);
					break;
				
				case 'sound':
					// Pagination
					var img = new Image();
					img.src = 'img/sound.png';
					pagination_link.appendChild(img);
					
					// Contents
					contents_div.appendChild(createSoundPlayer(data.content, 'cr_' + type + '_' + id + '_' + i));
					break;
			}
			
			pagination.appendChild(pagination_link);
			contents.appendChild(contents_div);
		}
		
		// Open the first page
		openPage(0);
		
		// Display the panel
		addClass(document.getElementById('content'), 'cr-check');
	}
}

function selectCrElement(type, id)
{
	var content = document.getElementById('content');
	
	// Select the element only if in select mode and it matches the type lock
	if(hasClass(content, 'cr-select') &&
		(hasClass(content, 'cr-all') || hasClass(content, 'cr-' + type)))
	{
		var elt = getRowById(type, id);
		
		var container = document.getElementById('evidence-display');
		emptyNode(container);
		
		var summary = document.createElement('div');
		addClass(summary, 'summary');
		populateCrElementSummary(summary, type, elt);
		container.appendChild(summary);
		
		var description = document.createElement('div');
		Bilingual.bind(description,type+'.'+elt.id+'.description',elt.description);
		addClass(description, 'description');
		container.appendChild(description);
		
		container.setAttribute('data-selected-elt', type + '_' + id);

		EngineEvents.emit('courtrecord:select', { type: type, id: id });
	}
}

//EXPORTED VARIABLES


//EXPORTED FUNCTIONS
function refreshCrElements()
{
	for(var type in {'evidence': 0, 'profiles': 0})
	{
		for(var i = 1 ; i < trial_data[type].length; i++)
		{
			document.getElementById('cr_' + type + '_' + trial_data[type][i].id).hidden = trial_data[type][i].hidden;
		}
	}
}

function setCrElementHidden(type, id, hidden)
{
	var elt = getRowById(type, id);

	if(elt)
	{
		elt.hidden = hidden;
		document.getElementById('cr_' + type + '_' + id).hidden = hidden;

		EngineEvents.emit('courtrecord:visibility', { type: type, id: id, hidden: hidden });
		debugRefreshCourtRecords();
	}
}

function populateCrElementSummary(container, type, elt)
{
	emptyNode(container);

	// Create structure
	var img = new Image();
	container.appendChild(img);

	// Text wrapper (for flex layout)
	var textWrapper = document.createElement('div');
	addClass(textWrapper, 'summary-text');
	container.appendChild(textWrapper);

	var name = document.createElement('span');
	addClass(name, 'name');
	textWrapper.appendChild(name);
	var metadata = document.createElement('span');
	addClass(metadata, 'civil_status');
	textWrapper.appendChild(metadata);

	// Populate with element data
	if(type == 'evidence')
	{
		img.src = getEvidenceIconUrl(elt);
		Bilingual.bind(name,type+'.'+elt.id+'.name',elt.name);
		Bilingual.bind(metadata,type+'.'+elt.id+'.metadata',elt.metadata);
	}
	else
	{
		img.src = getProfileIconUrl(elt);
		Bilingual.bind(name,type+'.'+elt.id+'.long_name',elt.long_name);
		Bilingual.bind(metadata,type+'.'+elt.id+'.civil_status',elt.civil_status);
	}
}

function populateCrElementDetails(container, type, id)
{
	emptyNode(container);
	
	var elt = getRowById(type, id);
	
	var summary = document.createElement('div');
	addClass(summary, 'summary');
	populateCrElementSummary(summary, type, elt);
	
	var description = document.createElement('div');
	addClass(description, 'description');
	Bilingual.bind(description,type+'.'+elt.id+'.description',elt.description);
	
	// Display
	container.appendChild(summary);
	container.appendChild(description);
}

//END OF MODULE
Modules.complete('player_courtrecord');
