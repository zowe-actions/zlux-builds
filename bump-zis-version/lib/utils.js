const { execFileSync } = require('child_process')
const fs = require('fs');
const path = require('path');
const semver = require('semver') 

class utils {

    // Validate caller-supplied versions before any repository operation.
    static normalizeBumpVersion(version) {
        if (typeof version !== 'string' || version !== version.trim()) {
            throw new Error('Invalid version: expected MAJOR, MINOR, PATCH or a semantic version')
        }
        const level = version.toUpperCase()
        if (['MAJOR', 'MINOR', 'PATCH'].includes(level)) {
            return level
        }
        if (!semver.valid(version)) {
            throw new Error('Invalid version: expected MAJOR, MINOR, PATCH or a semantic version')
        }
        return version
    }

	static sh(prog, args = [], options = {}) {
        return execFileSync(prog, args, options).toString().trim()
	}
	
	static sleep(ms) {
        return new Promise((resolve) => {
            setTimeout(resolve, ms);
        });
    }

    static dateTimeNow() {
        return (new Date()).toISOString().split('.')[0].replace(/[^0-9]/g, "")
    }
	
	static parseSemanticVersion(version) {
        var versionJson = {}
        versionJson['major'] = semver.major(version)
        versionJson['minor'] = semver.minor(version)
        versionJson['patch'] = semver.patch(version)
        const prerelease = semver.prerelease(version);
        versionJson['prerelease'] = prerelease ? (Array.isArray(prerelease) ? prerelease.join('.') : String(prerelease)) : ''
        return versionJson
    }
	
	static combineSemanticVersion(versionJson) {
        let version = `${versionJson['major']}.${versionJson['minor']}.${versionJson['patch']}`;
        if (versionJson['prerelease']) {
            version += `-${versionJson['prerelease']}`;
        }

        return version;
    }

	static fileExists(path, quiet) {
        try {
            fs.accessSync(path, fs.constants.F_OK)
            if (!quiet) {console.log(`${path} exists :D `)}
            return true
        } catch {
            if (!quiet) {console.warn(`${path} does not exist :(`)}
            return false
        }
    }

    static readFile(filePath) {
        return fs.readFileSync(filePath).toString();
    }

    static makeDir(dirPath) {
        fs.mkdirSync(dirPath, {recursive: true});
    }
	
	static bumpManifestVersion(manifest, version) {
        if (version == '') {
            version = 'MINOR';
        }

        const oldVersionLine = this.readFile(manifest).split("\n").find(line => line.indexOf("version:") >= 0)
        if (!oldVersionLine) {
            console.log(`Version is not defined in ${manifest}`);
            return;
        }
        const oldVersion = oldVersionLine.split(':')[1].trim();
        let oldVersionParsed = this.parseSemanticVersion(oldVersion);

        switch (version.toUpperCase()) {
            case 'PATCH':
                oldVersionParsed['patch'] = parseInt(oldVersionParsed['patch'], 10) + 1;
                break;
            case 'MINOR':
                oldVersionParsed['minor'] = parseInt(oldVersionParsed['minor'], 10) + 1;
                break;
            case 'MAJOR':
                oldVersionParsed['major'] = parseInt(oldVersionParsed['major'], 10) + 1;
                break;
            default:
                oldVersionParsed = this.parseSemanticVersion(version);
                break;
        }
        const newVersion = this.combineSemanticVersion(oldVersionParsed);

        const manifestContent = fs.readFileSync(manifest).toString();
        fs.writeFileSync(manifest, manifestContent.replace(/^version:.*$/m, `version: ${newVersion}`));

        return `v${newVersion}`;
    }
	
	static findAllFiles(directory, pname){
        if (typeof pname !== "string" || pname.startsWith("-")) {
            throw Error("pname is not a string or starts with a dash");
        }
        return utils.sh("find", [".", "-name", pname], {cwd: directory})
            .split("\n")
            .filter(line => line && !line.split("/").includes("node_modules"))
	}
	
	static bumpPackageVersion(packageFile, version){
		if (version == '') {
            version = 'MINOR';
        }
		
		if (version == 'PATCH'){
            this.sh("npm", ["version", "patch", "--force", "--ignore-scripts"], {cwd: path.dirname(packageFile)})
		} else if (version == 'MINOR'){
            this.sh("npm", ["version", "minor", "--force", "--ignore-scripts"], {cwd: path.dirname(packageFile)})
		} else if (version == 'MAJOR'){
            this.sh("npm", ["version", "major", "--force", "--ignore-scripts"], {cwd: path.dirname(packageFile)})
		} else {
			console.log(`Error: version seems to be missing`)
		}
	}
	
	static bumpDynamicVersion(packageFile){
		let oldVersion =  Number(this.sh("sed", ["-n", "s/^DYNLINK_PLUGIN_VERSION=//p", packageFile]));
		const newVersion = oldVersion + 1;
		const data = fs.readFileSync(`${packageFile}`, {encoding:'utf8', flag:'r'});
		const newData = data.replace(`DYNLINK_PLUGIN_VERSION=${oldVersion}`, `DYNLINK_PLUGIN_VERSION=${newVersion}`)
		fs.writeFileSync(`${packageFile}`, newData);
	}
	
	static bumpPackageJson(packageFile, version){
		if (version == '') {
            version = 'MINOR';
        }
		
        // example: "pluginVersion": "6.6.2",
        const m = this.readFile(packageFile).match(/"pluginVersion"\s*:\s*"([^"]+)"/)
        if (!m) {
            console.log(`Version is not defined in ${packageFile}`);
            return;
        }
        let oldVersion = m[1];
        let oldVersionParsed = this.parseSemanticVersion(oldVersion);

        switch (version.toUpperCase()) {
            case 'PATCH':
                oldVersionParsed['patch'] = parseInt(oldVersionParsed['patch'], 10) + 1;
                break;
            case 'MINOR':
                oldVersionParsed['minor'] = parseInt(oldVersionParsed['minor'], 10) + 1;
                break;
            case 'MAJOR':
                oldVersionParsed['major'] = parseInt(oldVersionParsed['major'], 10) + 1;
                break;
            default:
                oldVersionParsed = this.parseSemanticVersion(version);
                break;
        }
        const newVersion = this.combineSemanticVersion(oldVersionParsed);
		const data = fs.readFileSync(`${packageFile}`, {encoding:'utf8', flag:'r'});
		const newData = data.replace(`"pluginVersion": "${oldVersion}"`, `"pluginVersion": "${newVersion}"`)
		fs.writeFileSync(`${packageFile}`, newData);
		
	}
	
	static bumpEnvVersion(packageFile, version){
		const oldVersion = this.sh("sed", ["-n", "s/^VERSION=//p", packageFile]);
		if (!oldVersion) {
            console.log(`Version is not defined in ${packageFile}`);
            return;
        }
        let oldVersionParsed = this.parseSemanticVersion(oldVersion);
		switch (version.toUpperCase()) {
            case 'PATCH':
                oldVersionParsed['patch'] = parseInt(oldVersionParsed['patch'], 10) + 1;
                break;
            case 'MINOR':
                oldVersionParsed['minor'] = parseInt(oldVersionParsed['minor'], 10) + 1;
                break;
            case 'MAJOR':
                oldVersionParsed['major'] = parseInt(oldVersionParsed['major'], 10) + 1;
                break;
            default:
                oldVersionParsed = this.parseSemanticVersion(version);
                break;
        }
        const newVersion = this.combineSemanticVersion(oldVersionParsed);
		const data = fs.readFileSync(`${packageFile}`, {encoding:'utf8', flag:'r'});
		const newData = data.replace(`VERSION=${oldVersion}`, `VERSION=${newVersion}`)
		fs.writeFileSync(`${packageFile}`, newData);
	
	}
}


module.exports = utils;
