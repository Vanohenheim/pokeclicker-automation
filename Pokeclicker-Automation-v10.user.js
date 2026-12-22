// ==UserScript==
// @name         Pokeclicker Automation v10 (with Hacks)
// @namespace    https://github.com/iShadowFrost/pokeclicker-automation/
// @version      1.2
// @description  Automation for pokeclicker.com - Fork with Hacks component
// @author       GARCIN David (original), iShadowFrost (fork)
// @match        https://www.pokeclicker.com
// @icon         https://www.google.com/s2/favicons?sz=64&domain=pokeclicker.com
// @grant        none
// ==/UserScript==

// Load from specific commit to bypass GitHub raw cache
var releaseLabel = "6f826c11389fcf694582eea0e63c7511a00244c9";

// Set this to true if you want no feature to be enabled by default
var disableFeaturesByDefault = false;

// Set this to true if you want no setting to be enabled by default
var disableSettingsByDefault = false;

var pokeclickerAutomationReleaseUrl = "https://raw.githubusercontent.com/iShadowFrost/pokeclicker-automation/" + releaseLabel + "/";

// Github only serves plain-text so we can't load it as a script object directly
let xmlhttp = new XMLHttpRequest();
xmlhttp.onreadystatechange = function()
    {
        if ((xmlhttp.readyState == 4) && (xmlhttp.status == 200))
        {
            // Store the content into a script div
            var script = document.createElement('script');
            script.innerHTML = xmlhttp.responseText;
            script.id = "pokeclicker-automation-component-loader";
            document.head.appendChild(script);

            AutomationComponentLoader.loadFromUrl(pokeclickerAutomationReleaseUrl, disableFeaturesByDefault, disableSettingsByDefault);
        }
    }

// Download the content
xmlhttp.open("GET", pokeclickerAutomationReleaseUrl + "src/ComponentLoader.js", true);
xmlhttp.send();
